
'use server';

import { z } from 'zod';
import { auth } from '@/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import type { User } from '@/types'; // User type will be simpler now

// --- Mock User Store is REMOVED ---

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
    // Note: companyName and companyId are NOT returned by Firebase Auth.
    // The client (LoginPage) will be responsible for trying to get these from localStorage.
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
    const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    const firebaseUser = userCredential.user;
    
    // IMPORTANT: companyId and companyName are NOT stored in Firebase Auth.
    // They are generated here and returned to the client (SignupPage)
    // so it can store them in localStorage. This is a temporary bridge.
    // In a real app, this info would be saved to a database (e.g., Firestore)
    // associated with firebaseUser.uid.
    const companyId = `comp_${normalizedCompanyName}_${Date.now()}`;
    const userToReturn: User & { companyName: string; companyId: string } = { // Explicitly type what's returned
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      companyName: companyName.trim(), 
      companyId: companyId,
    };

    console.log('Firebase signup successful for:', firebaseUser.email, 'Generated company details:', {companyName: userToReturn.companyName, companyId: userToReturn.companyId});
    return { success: true, user: userToReturn };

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
