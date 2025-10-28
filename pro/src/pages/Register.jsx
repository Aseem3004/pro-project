import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore'; 
import { auth, db } from '../firebase/firebaseConfig';
import { useAuth } from '../context/AuthContext';

const Register = () => {
    const { user } = useAuth();
    
    // State declarations for all required fields
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [industry, setIndustry] = useState('FinTech'); // Default for industryTags
    const [stage, setStage] = useState('Ideation');     // Default for stage
    const [city, setCity] = useState('');               // New field for location
    const [country, setCountry] = useState('');         // New field for location
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    
    const navigate = useNavigate();

    if (user) {
        // If already logged in, navigate away
        return <Navigate to="/dashboard" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            // 1. AUTHENTICATION: Create the user account
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const newUser = userCredential.user;

            await updateProfile(newUser, { displayName: displayName });

            // 2. FIRESTORE PROFILE CREATION: Store all recommendation fields
            await setDoc(doc(db, 'users', newUser.uid), {
                uid: newUser.uid,
                displayName: displayName,
                industryTags: [industry],
                location: { 
                    city: city, 
                    state: '', // State kept empty for simplicity, unless required 
                    country: country 
                }, 
                stage: stage
            });
            
            // 3. NAVIGATION: Redirect to the dashboard
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(err.message || "An unexpected error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="w-full max-w-lg p-8 space-y-6 bg-white rounded-lg shadow-xl">
                <h2 className="text-2xl font-bold text-center text-indigo-700">
                    Join Hypes.In & Complete Your Profile
                </h2>
                {error && (
                    <div className="p-3 text-sm text-red-700 bg-red-100 border border-red-400 rounded">{error}</div>
                )}
                
                <form className="space-y-4" onSubmit={handleSubmit}>
                    <p className="text-sm font-semibold text-gray-700 border-b pb-2">Account Details</p>
                    
                    {/* INPUT 1: Display Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Display Name</label>
                        <input type="text" required value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                            className="w-full px-3 py-2 mt-1 border rounded-md" placeholder="e.g., Founder John" />
                    </div>
                    
                    {/* INPUT 2 & 3: Email & Password */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Email</label>
                        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 mt-1 border rounded-md" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Password (Min 6 Chars)</label>
                        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 mt-1 border rounded-md" />
                    </div>
                    
                    <p className="text-sm font-semibold text-gray-700 border-b pb-2 pt-4">Recommendation Profile</p>

                    {/* INPUT 4: Primary Industry Tag */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Primary Industry Tag</label>
                        <select required value={industry} onChange={(e) => setIndustry(e.target.value)}
                            className="w-full px-3 py-2 mt-1 border rounded-md">
                            <option value="FinTech">FinTech</option>
                            <option value="HealthTech">HealthTech</option>
                            <option value="EdTech">EdTech</option>
                            <option value="SaaS">SaaS</option>
                        </select>
                    </div>

                    {/* INPUT 5: Startup Stage */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Startup Stage</label>
                        <select required value={stage} onChange={(e) => setStage(e.target.value)}
                            className="w-full px-3 py-2 mt-1 border rounded-md">
                            <option value="Ideation">Ideation</option>
                            <option value="Seed">Seed</option>
                            <option value="Growth">Growth</option>
                        </select>
                    </div>
                    
                    {/* INPUT 6 & 7: Location Details */}
                    <div className="flex space-x-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700">City</label>
                            <input type="text" required value={city} onChange={(e) => setCity(e.target.value)}
                                className="w-full px-3 py-2 mt-1 border rounded-md" placeholder="e.g., San Francisco" />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700">Country</label>
                            <input type="text" required value={country} onChange={(e) => setCountry(e.target.value)}
                                className="w-full px-3 py-2 mt-1 border rounded-md" placeholder="e.g., USA" />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center py-3 px-4 border rounded-md shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 mt-6"
                    >
                        {isLoading ? "Creating Account..." : "Register and Connect"}
                    </button>
                </form>

                <div className="text-sm text-center">
                    <p className="text-gray-600">
                        Already a member?{' '}
                        <button 
                            onClick={() => navigate('/login')}
                            className="font-medium text-indigo-600 hover:text-indigo-500"
                        >
                            Log In
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
