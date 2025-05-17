
'use server';

import { z } from 'zod';
import type { User } from '@/types';

// --- Start of HMR-Resilient Mock User Store ---
declare global {
  // eslint-disable-next-line no-var
  var __mockUsers__: User[] | undefined;
}

let mockUsers: User[];

if (process.env.NODE_ENV === 'production') {
  mockUsers = [];
} else {
  if (!global.__mockUsers__) {
    global.__mockUsers__ = [];
  }
  mockUsers = global.__mockUsers__;
}
// --- End of HMR-Resilient Mock User Store ---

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
  const normalizedEmail = email.toLowerCase();

  console.log('Attempting login for:', normalizedEmail);
  console.log('Mock users at time of login attempt:', JSON.stringify(mockUsers.map(u => ({email: u.email, companyName: u.companyName, companyId: u.companyId}))));
  
  const existingUser = mockUsers.find(user => user.email === normalizedEmail);

  if (existingUser && existingUser.password === password) { // In a real app, compare hashed passwords
    console.log('Login successful for:', normalizedEmail);
    return { success: true, user: { id: existingUser.id, email: existingUser.email, companyName: existingUser.companyName, companyId: existingUser.companyId } };
  } else {
    console.log('Login failed for:', normalizedEmail);
    if (!existingUser) {
      console.log('Reason: User not found.');
    } else {
      console.log('Reason: Password mismatch.');
    }
    return { success: false, error: 'Invalid email or password.' };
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
  const normalizedCompanyName = companyName.toLowerCase().replace(/\s+/g, '_');

  console.log('Attempting signup for:', normalizedEmail);
  if (mockUsers.some(user => user.email === normalizedEmail)) {
    console.log('Signup failed: User already exists with email:', normalizedEmail);
    return { success: false, error: 'An account with this email already exists.' };
  }

  const companyId = `comp_${normalizedCompanyName}_${Date.now()}`;

  const newUser: User = {
    id: `user_${Date.now()}`, 
    companyName,
    email: normalizedEmail,
    password, // In a real app, HASH this password before storing
    companyId,
  };
  mockUsers.push(newUser);
  console.log('Signup successful for:', normalizedEmail, 'New user:', JSON.stringify(newUser));
  console.log('Current mock users:', JSON.stringify(mockUsers.map(u => ({email: u.email, companyName: u.companyName, companyId: u.companyId}))));
  
  return { success: true, user: { id: newUser.id, email: newUser.email, companyName: newUser.companyName, companyId: newUser.companyId } };
}
