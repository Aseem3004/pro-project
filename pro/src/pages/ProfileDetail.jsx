import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebaseConfig';
import { doc, getDoc, addDoc, serverTimestamp, query, where, getDocs, collection } from 'firebase/firestore';
import { useState, useEffect } from 'react';

const ProfileDetail = () => {
    const { uid } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const profileDoc = await getDoc(doc(db, 'users', uid));
                if (profileDoc.exists()) {
                    setProfile({ uid: profileDoc.id, ...profileDoc.data() });
                } else {
                    setError('Profile not found');
                }
            } catch (err) {
                setError('Failed to load profile');
                console.error('Profile fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        
        if (uid) {
            fetchProfile();
        }
    }, [uid]);
    
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading profile...</p>
                </div>
            </div>
        );
    }
    
    if (error || !profile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
                    <p className="text-gray-600 mb-4">{error || 'This profile does not exist.'}</p>
                    <button 
                        onClick={() => navigate('/dashboard')}
                        className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const handleConnect = async () => {
        try {
            // Check if request already exists
            const existingQuery = query(
                collection(db, 'connectionRequests'),
                where('senderUid', '==', user.uid),
                where('receiverUid', '==', profile.uid)
            );
            const existingSnapshot = await getDocs(existingQuery);
            
            if (!existingSnapshot.empty) {
                alert('You have already sent a connection request to this user');
                return;
            }

            // Create connection request
            await addDoc(collection(db, 'connectionRequests'), {
                senderUid: user.uid,
                senderName: user.displayName || user.email,
                receiverUid: profile.uid,
                receiverName: profile.displayName || profile.email,
                status: 'pending',
                createdAt: serverTimestamp(),
                message: 'Wants to connect with you'
            });

            alert(`Connection request sent to ${profile.displayName || profile.email}!`);
        } catch (error) {
            console.error('Error sending connection request:', error);
            alert('Failed to send connection request');
        }
    };

    const handleBack = () => {
        navigate('/dashboard');
    };

    return (
        <div className="min-h-screen bg-gray-100">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <button 
                        onClick={handleBack}
                        className="text-indigo-600 hover:text-indigo-800 mb-4"
                    >
                        ← Back to Dashboard
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xl">
                            {(profile.displayName || profile.email || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{profile.displayName || profile.email || 'Unknown'}</h1>
                            <p className="text-gray-600">{profile.stage || 'No stage'} • {profile.location?.city || 'No location'}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Profile Info */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">About</h2>
                            <p className="text-gray-700 leading-relaxed">
                                {profile.bio || 'No bio available yet. This user hasn\'t added their bio information.'}
                            </p>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Industry & Stage</h2>
                            <div className="flex flex-wrap gap-2 mb-4">
                                {(profile.industryTags || []).map(tag => (
                                    <span key={tag} className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium">
                                        {tag}
                                    </span>
                                ))}
                                {(!profile.industryTags || profile.industryTags.length === 0) && (
                                    <span className="text-gray-500 text-sm">No industry tags</span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-gray-600">Stage:</span>
                                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                                    {profile.stage || 'Not specified'}
                                </span>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Interests</h2>
                            <div className="flex flex-wrap gap-2">
                                {(profile.interests || []).map(interest => (
                                    <span key={interest} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                        {interest}
                                    </span>
                                ))}
                                {(!profile.interests || profile.interests.length === 0) && (
                                    <span className="text-gray-500 text-sm">No interests specified</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Actions */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-lg shadow-sm p-6 sticky top-4">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Connect</h3>
                            
                            <button 
                                onClick={handleConnect}
                                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors font-medium mb-4"
                            >
                                Send Connection Request
                            </button>
                            
                            <div className="space-y-3 text-sm text-gray-600">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                                    <span>Available for collaboration</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                                    <span>Open to partnerships</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                                    <span>Looking for co-founders</span>
                                </div>
                            </div>

                            <div className="mt-6 pt-6 border-t">
                                <h4 className="font-medium text-gray-900 mb-2">Contact</h4>
                                <p className="text-sm text-gray-600">{profile.email || 'Email not available'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileDetail;
