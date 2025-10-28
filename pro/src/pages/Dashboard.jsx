import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import RecommendationSidebar from '../components/RecommendationSidebar';
import ConnectionRequests from '../components/ConnectionRequests';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, getDocs, addDoc, serverTimestamp, query, where } from 'firebase/firestore';

const Dashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [allProfiles, setAllProfiles] = useState([]);
    const [loadingProfiles, setLoadingProfiles] = useState(true);
    const [profilesError, setProfilesError] = useState(null);
    const handleLogout = () => signOut(auth);

    useEffect(() => {
        const loadAllProfiles = async () => {
            if (!user) return;
            try {
                const snap = await getDocs(collection(db, 'users'));
                const list = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
                setAllProfiles(list);
            } catch (e) {
                console.error('Load profiles error', e);
                setProfilesError('Failed to load profiles.');
            } finally {
                setLoadingProfiles(false);
            }
        };
        loadAllProfiles();
    }, [user]);

    return (
        <div className="min-h-screen flex bg-gray-100">
            {/* Recommendation Sidebar Column */}
            <aside className="w-72 bg-white shadow-lg border-r border-gray-200 p-4 sticky top-0 h-screen overflow-y-auto">
                <h1 className="text-2xl font-extrabold text-indigo-700 mb-6">Hypes.In</h1>
                
                <div className="mb-6 pb-4 border-b">
                    <p className="text-sm font-medium text-gray-700 truncate">
                        Signed in as: {user?.email}
                    </p>
                    <button onClick={handleLogout} className="mt-2 text-sm text-red-500 hover:text-red-700">
                        Log Out
                    </button>
                </div>

                {/* The Core Project Component */}
                <RecommendationSidebar />
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 p-8">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Founder Dashboard</h2>
                <p className="text-gray-600">Welcome to the core of connection, collaboration, and growth.</p>
                
                {/* Connection Requests Section */}
                <div className="mt-8 mb-8">
                    <ConnectionRequests />
                </div>
                
                <section className="mt-8">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4">All Profiles ({allProfiles.length})</h3>
                    {loadingProfiles ? (
                        <p className="text-gray-500">Loading profiles...</p>
                    ) : profilesError ? (
                        <p className="text-red-500 text-sm">{profilesError}</p>
                    ) : allProfiles.length === 0 ? (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                            <h4 className="font-semibold text-yellow-800 mb-2">No profiles found</h4>
                            <p className="text-yellow-700 text-sm">Register some users to see profiles here. Each registered user will appear in this list.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {allProfiles.map(p => (
                                <div key={p.uid} className="p-4 bg-white rounded border border-gray-200 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold">
                                            {(p.displayName || p.email || 'U').charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{p.displayName || p.email || 'Unknown'}</p>
                                            <p className="text-xs text-gray-500">{p.stage || '—'} • {p.location?.city || '—'}</p>
                                        </div>
                                    </div>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {(p.industryTags || []).map(tag => (
                                            <span key={tag} className="text-xs text-indigo-700 bg-indigo-50 rounded px-2 py-1">{tag}</span>
                                        ))}
                                        {(p.interests || []).slice(0, 2).map(interest => (
                                            <span key={interest} className="text-xs text-green-700 bg-green-50 rounded px-2 py-1">{interest}</span>
                                        ))}
                                    </div>
                                    <div className="mt-3 flex gap-2">
                                        <button 
                                            onClick={() => navigate(`/profile/${p.uid}`)}
                                            className="text-xs text-indigo-500 hover:underline"
                                        >
                                            View Profile
                                        </button>
                                        <button 
                                            onClick={async () => {
                                                try {
                                                    // Check if request already exists
                                                    const existingQuery = query(
                                                        collection(db, 'connectionRequests'),
                                                        where('senderUid', '==', user.uid),
                                                        where('receiverUid', '==', p.uid)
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
                                                        receiverUid: p.uid,
                                                        receiverName: p.displayName || p.email,
                                                        status: 'pending',
                                                        createdAt: serverTimestamp(),
                                                        message: 'Wants to connect with you'
                                                    });

                                                    alert(`Connection request sent to ${p.displayName || p.email}!`);
                                                } catch (error) {
                                                    console.error('Error sending connection request:', error);
                                                    alert('Failed to send connection request');
                                                }
                                            }}
                                            className="text-xs text-green-500 hover:underline"
                                        >
                                            Connect
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Dashboard;