
'use server';

import { z } from 'zod';
import { auth, db } from '@/lib/firebase'; // Import db for Firestore
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore'; // Firestore functions
import type { UserProfile } from '@/types';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

const signupSchema = z.object({
  companyName: z.string().min(2, 'Company name is required'),
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function loginUser(formData: FormData) {
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = loginSchema.safeParse(rawFormData);

  if (!validation.success) {
    return { success: false, error: validation.error.flatten().fieldErrors };
  }

  const { email, password } = validation.data;

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    console.log('Firebase login successful for:', firebaseUser.email);
    
    // User is authenticated with Firebase.
    // The client (LoginPage) will now call getUserCompanyProfile to fetch company details.
    return { 
      success: true, 
      user: { 
        uid: firebaseUser.uid, 
        email: firebaseUser.email 
      } 
    };
  } catch (error: any) {
    console.error('Firebase login error:', error);
    let errorMessage = 'Login failed. Please check your credentials.';
    if (error.code) {
      switch (error.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          errorMessage = 'Invalid email or password.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address.';
          break;
        default:
          errorMessage = 'An unexpected error occurred during login.';
      }
    }
    return { success: false, error: errorMessage };
  }
}

export async function signupUser(formData: FormData) {
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = signupSchema.safeParse(rawFormData);

  if (!validation.success) {
    return { success: false, error: validation.error.flatten().fieldErrors };
  }

  const { companyName, email, password } = validation.data;
  const normalizedEmail = email.toLowerCase();
  const normalizedCompanyName = companyName.trim().toLowerCase().replace(/\s+/g, '_');

  try {
    // 1. Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    const firebaseUser = userCredential.user;
    
    // 2. Generate companyId
    const companyId = `comp_${normalizedCompanyName}_${Date.now()}`;
    const trimmedCompanyName = companyName.trim();

    // 3. Create user profile document in Firestore
    const userProfileForDb: Omit<UserProfile, 'createdAt'> & { createdAt: Timestamp } = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      companyName: trimmedCompanyName,
      companyId: companyId,
      createdAt: Timestamp.now(),
    };
    
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    await setDoc(userDocRef, userProfileForDb);

    console.log('Firebase signup successful for:', firebaseUser.email, 'User profile created in Firestore with companyId:', companyId);
    
    // Return basic user info. Client will fetch full profile if needed after login.
    return { 
      success: true, 
      user: { 
        uid: firebaseUser.uid, 
        email: firebaseUser.email 
        // No longer returning companyId and companyName here
      } 
    };

  } catch (error: any) {
    console.error('Firebase signup error:', error);
    let errorMessage = 'Could not create account. Please try again.';
    if (error.code) {
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'An account with this email already exists.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Password is too weak. It must be at least 6 characters.';
          break;
        default:
          errorMessage = 'An unexpected error occurred during signup.';
      }
    }
    return { success: false, error: errorMessage };
  }
}


export async function getUserCompanyProfile(uid: string): Promise<{ success: boolean; profile?: UserProfile; error?: string }> {
  if (!uid) {
    return { success: false, error: 'User ID is required.' };
  }
  try {
    const userDocRef = doc(db, 'users', uid);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      const profile: UserProfile = {
        uid: data.uid,
        email: data.email,
        companyName: data.companyName,
        companyId: data.companyId,
        createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
      };
      console.log(`User profile fetched for UID ${uid}:`, profile);
      return { success: true, profile };
    } else {
      console.warn(`No user profile found in Firestore for UID: ${uid}`);
      return { success: false, error: 'User profile not found.' };
    }
  } catch (error: any) {
    console.error('Error fetching user profile from Firestore:', error);
    return { success: false, error: 'Failed to fetch user profile.' };
  }
}
