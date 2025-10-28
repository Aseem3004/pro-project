const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();
const db = admin.firestore();
const adminAuth = admin.auth(); 
const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

// --- Authentication Middleware ---
const isAuthenticated = async (req, res, next) => {
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
        functions.logger.error('No Firebase ID token was passed.');
        return res.status(403).send('Unauthorized');
    }
    const idToken = req.headers.authorization.split('Bearer ')[1];
    
    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken); 
        req.user = decodedToken;
        next();
    } catch (error) {
        functions.logger.error('Authentication Error:', error.code, error.message);
        return res.status(403).send('Unauthorized');
    }
};

// --- Recommendation Scoring Logic (Day 4) ---
function calculateScore(currentUser, candidateUser) {
    let score = 0;
    
    if (!currentUser || !candidateUser) return 0;

    // --- DEBUG LOG START ---
    // Log the key fields being compared
    console.log(`--- Scoring against ${candidateUser.displayName} ---`);
    console.log(`User Tags: ${currentUser.industryTags}, Candidate Tags: ${candidateUser.industryTags}`);
    console.log(`User City: ${currentUser.location ? currentUser.location.city : 'N/A'}, Candidate City: ${candidateUser.location ? candidateUser.location.city : 'N/A'}`);
    console.log(`User Stage: ${currentUser.stage}, Candidate Stage: ${candidateUser.stage}`);
    // --- DEBUG LOG END ---
    
    // 1. Shared Industry Tags (Weight: x2)
    const currentUserTags = new Set(currentUser.industryTags || []);
    let sharedIndustryTags = 0;
    
    const candidateTags = candidateUser.industryTags || [];
    if (Array.isArray(candidateTags)) {
        candidateTags.forEach(tag => {
            if (currentUserTags.has(tag)) {
                sharedIndustryTags++;
            }
        });
    }
    score += (sharedIndustryTags * 2);

    // 2. Location Proximity (Same City? Weight: +1)
    const userCity = currentUser.location ? currentUser.location.city : undefined;
    const candidateCity = candidateUser.location ? candidateUser.location.city : undefined;
    
    if (userCity && candidateCity && userCity === candidateCity) {
        score += 1;
    }
    
    // 3. Startup Stage (Same Stage? Weight: +1)
    const userStage = currentUser.stage;
    const candidateStage = candidateUser.stage;
    
    if (userStage && candidateStage && userStage === candidateStage) {
        score += 1;
    }
    
    console.log(`Final Score: ${score}`);
    return score;
}

// --- REST Endpoint (/api/recommendations/:uid) (Day 5) ---
app.get('/recommendations/:uid', isAuthenticated, async (req, res) => {
    const userId = req.params.uid;
    
    if (req.user.uid !== userId) {
        console.log("Forbidden access attempt."); 
        return res.status(403).send("Forbidden: Resource access denied.");
    }

    try {
        const recDoc = await db.collection('users').doc(userId)
            .collection('recommendations').doc('cachedRecs').get();
        
        if (recDoc.exists && recDoc.data().profiles) {
            return res.json(recDoc.data().profiles);
        }
        
        const userProfileDoc = await db.collection('users').doc(userId).get();
        
        if (!userProfileDoc.exists) {
             functions.logger.warn(`Profile document missing for user: ${userId}`);
             return res.json([]);
        }
        
        const currentUserProfile = userProfileDoc.data();
        
        let recommendations = [];
        let fillers = [];

        const candidateSnapshot = await db.collection('users').limit(50).get();

        candidateSnapshot.docs.forEach(doc => {
            if (doc.id !== userId) {
                const candidateProfile = doc.data();
                
                if (currentUserProfile && candidateProfile) {
                    const score = calculateScore(currentUserProfile, candidateProfile);
                    
                    const recommendationData = {
                        uid: doc.id, 
                        score: score,
                        displayName: candidateProfile.displayName
                    };
                    
                    if (score > 0) {
                        recommendations.push(recommendationData);
                    } else {
                        fillers.push(recommendationData);
                    }
                }
            }
        });
        
        recommendations.sort((a, b) => b.score - a.score);
        
        const MAX_RECS = 5;
        let finalRecs = recommendations.slice(0, MAX_RECS);

        if (finalRecs.length < MAX_RECS && fillers.length > 0) {
            const requiredFillers = MAX_RECS - finalRecs.length;
            fillers.sort(() => 0.5 - Math.random());
            const selectedFillers = fillers.slice(0, requiredFillers);
            finalRecs = finalRecs.concat(selectedFillers);
        }

        await db.collection('users').doc(userId).collection('recommendations').doc('cachedRecs').set({
            profiles: finalRecs,
            timestamp: admin.firestore.FieldValue.serverTimestamp() 
        }, { merge: true });

        return res.json(finalRecs);

    } catch (error) {
        functions.logger.error("Error in recommendations endpoint:", error);
        res.status(500).send("Internal Server Error during recommendation process.");
    }
});

// Export the Express App as a Cloud Function
exports.api = functions.https.onRequest(app);
