import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, getDocs, doc, getDoc, addDoc, serverTimestamp, query, where } from 'firebase/firestore';

const RecommendationSidebar = () => {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const [recommendations, setRecommendations] = useState([]);
    const [isLoadingRecs, setIsLoadingRecs] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRecommendations = async () => {
            if (loading || !user) return;

            try {
                // 1) Load current user's profile
                const myProfileDocRef = doc(db, 'users', user.uid);
                const myProfileSnap = await getDoc(myProfileDocRef);
                const myProfile = myProfileSnap.exists() ? myProfileSnap.data() : null;

                // 2) Load all profiles
                const profilesSnapshot = await getDocs(collection(db, 'users'));
                const allProfiles = profilesSnapshot.docs
                    .map(d => ({ uid: d.id, ...d.data() }))
                    .filter(p => p.uid !== user.uid);

                // 3) Compute similarity scores
                const normalizeArray = (value) => {
                    if (!value) return [];
                    if (Array.isArray(value)) return value.map(v => String(v).toLowerCase());
                    return String(value).split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
                };

                const mySkills = normalizeArray(myProfile?.industryTags);
                const myInterests = normalizeArray(myProfile?.interests);
                const myLocation = (myProfile?.location?.city || '').toLowerCase();
                const myRole = (myProfile?.stage || '').toLowerCase();

                const scoreProfile = (p) => {
                    const skills = normalizeArray(p.industryTags);
                    const interests = normalizeArray(p.interests);
                    const location = (p.location?.city || '').toLowerCase();
                    const role = (p.stage || '').toLowerCase();

                    const skillOverlap = skills.filter(s => mySkills.includes(s)).length;
                    const interestOverlap = interests.filter(i => myInterests.includes(i)).length;

                    let score = 0;
                    score += skillOverlap * 3;       // skills are strong signal
                    score += interestOverlap * 2;    // interests are medium signal
                    if (myLocation && location && myLocation === location) score += 1.5;
                    if (myRole && role && myRole === role) score += 1.0;

                    return score;
                };

                let scored = allProfiles.map(p => ({
                    uid: p.uid,
                    displayName: p.displayName || p.name || p.email || 'Unknown',
                    photoURL: p.photoURL,
                    industryTags: p.industryTags || [],
                    stage: p.stage || '',
                    location: p.location || {},
                    interests: p.interests || [],
                    score: scoreProfile(p)
                }));

                // 4) Sort and pick top 5; if all zero, fall back to top 5 by presence
                const anyPositive = scored.some(x => x.score > 0);
                scored = scored.sort((a, b) => b.score - a.score);
                const topFive = (anyPositive ? scored : scored.sort((a, b) => (b.displayName ? 1 : 0) - (a.displayName ? 1 : 0))).slice(0, 5);

                setRecommendations(topFive);
            } catch (err) {
                setError('Failed to load recommendations from Firestore.');
                console.error('Recommendation Error:', err);
            } finally {
                setIsLoadingRecs(false);
            }
        };

        fetchRecommendations();
    }, [user, loading]);

    if (isLoadingRecs) {
        return (
            <div className="p-4 bg-gray-50 rounded-lg animate-pulse">
                <h3 className="font-semibold text-lg mb-4 text-gray-700">You May Want to Connect With...</h3>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
        );
    }

    if (recommendations.length === 0) {
        return (
            <div className="p-4 bg-yellow-50 rounded-lg text-gray-600">
                <h3 className="font-semibold text-lg mb-4 text-gray-700">You May Want to Connect With...</h3>
                <p className="text-sm">No matches found yet. Register more users to see recommendations!</p>
            </div>
        );
    }

    const handleConnect = async (targetUid, targetName) => {
        try {
            // Check if request already exists
            const existingQuery = query(
                collection(db, 'connectionRequests'),
                where('senderUid', '==', user.uid),
                where('receiverUid', '==', targetUid)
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
                receiverUid: targetUid,
                receiverName: targetName,
                status: 'pending',
                createdAt: serverTimestamp(),
                message: 'Wants to connect with you'
            });

            alert(`Connection request sent to ${targetName}!`);
        } catch (error) {
            console.error('Error sending connection request:', error);
            alert('Failed to send connection request');
        }
    };

    const RecCard = ({ profile }) => (
        <div className="p-3 mb-3 border border-gray-100 rounded-md shadow-sm">
            <p className="font-medium text-sm text-indigo-600">{profile.displayName}</p>
            <p className="text-xs text-gray-500">Match Score: {profile.score.toFixed(1)}</p>
            <p className="text-xs text-gray-400">{profile.industryTags?.join(', ') || 'No industry'} • {profile.stage || 'No stage'}</p>
            <p className="text-xs text-gray-400">{profile.location?.city || 'No location'}</p>
            
            <div className="flex justify-between items-center mt-2">
                <button 
                    onClick={() => navigate(`/profile/${profile.uid}`)}
                    className="text-xs text-indigo-500 hover:underline"
                >
                    View Profile
                </button>
                <button 
                    onClick={() => handleConnect(profile.uid, profile.displayName)}
                    className="px-2 py-1 text-xs text-white bg-green-500 rounded hover:bg-green-600 transition"
                >
                    Connect
                </button>
            </div>
        </div>
    );

    return (
        <div className="p-2 bg-white">
            <h3 className="font-semibold text-lg mb-4 text-gray-800 border-b pb-2">You May Want to Connect With...</h3>
            
            {recommendations.map(profile => (
                <RecCard key={profile.uid} profile={profile} />
            ))}
            
            {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
        </div>
    );
};

export default RecommendationSidebar;