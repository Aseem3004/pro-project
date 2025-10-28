import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebaseConfig';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const ConnectionRequests = () => {
    const { user } = useAuth();
    const [sentRequests, setSentRequests] = useState([]);
    const [receivedRequests, setReceivedRequests] = useState([]);
    const [acceptedConnections, setAcceptedConnections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('received');

    useEffect(() => {
        if (!user) return;

        const loadRequests = async () => {
            try {
                // Load sent requests
                const sentQuery = query(
                    collection(db, 'connectionRequests'),
                    where('senderUid', '==', user.uid),
                    where('status', '==', 'pending')
                );
                const sentSnapshot = await getDocs(sentQuery);
                const sent = sentSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setSentRequests(sent);

                // Load received requests
                const receivedQuery = query(
                    collection(db, 'connectionRequests'),
                    where('receiverUid', '==', user.uid),
                    where('status', '==', 'pending')
                );
                const receivedSnapshot = await getDocs(receivedQuery);
                const received = receivedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setReceivedRequests(received);

                // Load accepted connections
                const acceptedQuerySent = query(
                    collection(db, 'connectionRequests'),
                    where('senderUid', '==', user.uid),
                    where('status', '==', 'accepted')
                );
                const acceptedQueryReceived = query(
                    collection(db, 'connectionRequests'),
                    where('receiverUid', '==', user.uid),
                    where('status', '==', 'accepted')
                );
                const [sentAccepted, receivedAccepted] = await Promise.all([
                    getDocs(acceptedQuerySent),
                    getDocs(acceptedQueryReceived)
                ]);
                const accepted = [
                    ...sentAccepted.docs.map(doc => ({ id: doc.id, ...doc.data() })),
                    ...receivedAccepted.docs.map(doc => ({ id: doc.id, ...doc.data() }))
                ];
                setAcceptedConnections(accepted);
            } catch (error) {
                console.error('Error loading requests:', error);
            } finally {
                setLoading(false);
            }
        };

        loadRequests();
    }, [user]);

    const handleAccept = async (requestId) => {
        try {
            const requestDoc = doc(db, 'connectionRequests', requestId);
            await updateDoc(requestDoc, {
                status: 'accepted',
                acceptedAt: serverTimestamp()
            });
            
            // Reload requests
            const receivedQuery = query(
                collection(db, 'connectionRequests'),
                where('receiverUid', '==', user.uid),
                where('status', '==', 'pending')
            );
            const receivedSnapshot = await getDocs(receivedQuery);
            const received = receivedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setReceivedRequests(received);

            // Update accepted list
            const acceptedQuery = query(
                collection(db, 'connectionRequests'),
                where('receiverUid', '==', user.uid),
                where('status', '==', 'accepted')
            );
            const acceptedSnapshot = await getDocs(acceptedQuery);
            const accepted = acceptedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAcceptedConnections(prev => [...accepted, ...prev]);

            alert('Connection request accepted!');
        } catch (error) {
            console.error('Error accepting request:', error);
            alert('Failed to accept request');
        }
    };

    const handleReject = async (requestId) => {
        try {
            const requestDoc = doc(db, 'connectionRequests', requestId);
            await updateDoc(requestDoc, {
                status: 'rejected'
            });
            
            // Remove from received requests
            setReceivedRequests(prev => prev.filter(req => req.id !== requestId));
            alert('Connection request rejected');
        } catch (error) {
            console.error('Error rejecting request:', error);
            alert('Failed to reject request');
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
                    <div className="h-20 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    const RequestCard = ({ request, type }) => (
        <div className="border border-gray-200 rounded-lg p-4 mb-3 bg-gray-50">
            <div className="flex items-center justify-between">
                <div>
                    <p className="font-medium text-gray-900">{request.senderName || request.receiverName || 'Unknown User'}</p>
                    <p className="text-xs text-gray-500 mt-1">{request.message || 'Wants to connect with you'}</p>
                </div>
                {type === 'received' && (
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleAccept(request.id)}
                            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                        >
                            Accept
                        </button>
                        <button
                            onClick={() => handleReject(request.id)}
                            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                        >
                            Reject
                        </button>
                    </div>
                )}
                {type === 'sent' && (
                    <span className="text-xs text-gray-500">Pending</span>
                )}
            </div>
        </div>
    );

    const ConnectionCard = ({ connection }) => (
        <div className="border border-gray-200 rounded-lg p-4 mb-3 bg-green-50">
            <div className="flex items-center justify-between">
                <div>
                    <p className="font-medium text-gray-900">{connection.senderName || connection.receiverName || 'Unknown User'}</p>
                    <p className="text-xs text-gray-500 mt-1">Connected</p>
                </div>
                <span className="text-xs text-green-700 font-medium">✓ Accepted</span>
            </div>
        </div>
    );

    return (
        <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Connection Requests</h3>
            
            {/* Tabs */}
            <div className="flex gap-2 mb-4 border-b">
                <button
                    onClick={() => setActiveTab('received')}
                    className={`px-4 py-2 text-sm font-medium ${
                        activeTab === 'received'
                            ? 'text-indigo-600 border-b-2 border-indigo-600'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Received ({receivedRequests.length})
                </button>
                <button
                    onClick={() => setActiveTab('sent')}
                    className={`px-4 py-2 text-sm font-medium ${
                        activeTab === 'sent'
                            ? 'text-indigo-600 border-b-2 border-indigo-600'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Sent ({sentRequests.length})
                </button>
                <button
                    onClick={() => setActiveTab('accepted')}
                    className={`px-4 py-2 text-sm font-medium ${
                        activeTab === 'accepted'
                            ? 'text-indigo-600 border-b-2 border-indigo-600'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Accepted ({acceptedConnections.length})
                </button>
            </div>

            {/* Content */}
            <div className="max-h-96 overflow-y-auto">
                {activeTab === 'received' && (
                    <div>
                        {receivedRequests.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-8">No pending requests</p>
                        ) : (
                            receivedRequests.map(request => (
                                <RequestCard key={request.id} request={request} type="received" />
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'sent' && (
                    <div>
                        {sentRequests.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-8">No sent requests</p>
                        ) : (
                            sentRequests.map(request => (
                                <RequestCard key={request.id} request={request} type="sent" />
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'accepted' && (
                    <div>
                        {acceptedConnections.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-8">No accepted connections yet</p>
                        ) : (
                            acceptedConnections.map(connection => (
                                <ConnectionCard key={connection.id} connection={connection} />
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ConnectionRequests;

