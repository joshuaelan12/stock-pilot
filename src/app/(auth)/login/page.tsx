
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { loginUser, getUserCompanyProfile } from '@/app/auth/actions'; // Import getUserCompanyProfile
import { useState } from 'react'; // Removed useEffect as it's not directly used here
import { Loader2 } from 'lucide-react';
import Logo from '@/components/logo';

const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export default function LoginPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attemptedLoginAndProfileFetch, setAttemptedLoginAndProfileFetch] = useState(false);


  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(data: LoginFormValues) {
    setIsSubmitting(true);
    setAttemptedLoginAndProfileFetch(false);
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);

    const loginResult = await loginUser(formData); 
    
    if (loginResult.success && loginResult.user) {
      // Firebase login was successful. Now, fetch company profile from Firestore.
      const profileResult = await getUserCompanyProfile(loginResult.user.uid);
      setAttemptedLoginAndProfileFetch(true);


      if (profileResult.success && profileResult.profile) {
        const { companyId, companyName } = profileResult.profile;
        if (companyId && companyId.startsWith('comp_') && companyName && companyName.length >= 2) {
          // Store fetched company details in localStorage (acts as a session cache)
          localStorage.setItem('currentCompanyId', companyId);
          localStorage.setItem('currentCompanyName', companyName);
          console.log('LoginPage: Fetched company profile from Firestore and stored to localStorage:', { companyId, companyName });

          toast({
            title: 'Login Successful',
            description: `Welcome back, ${companyName}! Redirecting to dashboard...`,
          });
          router.push('/'); 
        } else {
          // Profile fetched, but company details are invalid/missing in the profile
          console.warn('LoginPage: Firebase login successful, profile fetched, but company details in profile are invalid/missing.', profileResult.profile);
          toast({
            title: 'Login Successful, Company Setup Incomplete',
            description: "Your company information seems incomplete in your profile. Please contact support or try signing up again if this is unexpected.",
            variant: 'destructive', 
            duration: 10000, 
          });
          // Don't redirect, user needs to resolve this.
        }
      } else {
        // Firebase login successful, but failed to fetch company profile from Firestore.
        console.warn('LoginPage: Firebase login successful, but failed to fetch company profile from Firestore.', profileResult.error);
        toast({
          title: 'Login Successful, Profile Issue',
          description: profileResult.error || "Could not retrieve your company information. This can happen if your signup was incomplete or if you're on a new device. Please try signing up on this device, or contact support.",
          variant: 'default', 
          duration: 10000, 
        });
        // Don't redirect.
      }
    } else {
      // Firebase login failed
      const errorMessage = typeof loginResult.error === 'string' 
        ? loginResult.error 
        : (loginResult.error && (loginResult.error.email?.[0] || loginResult.error.password?.[0])) || 'Invalid email or password. Please try again.';
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
      setAttemptedLoginAndProfileFetch(true); // Indicate login attempt failed
    }
    setIsSubmitting(false);
  }

  return (
    <Card className="w-full">
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center mb-4">
          <Logo />
        </div>
        <CardTitle className="text-2xl">Login to StockPilot</CardTitle>
        <CardDescription>
          Enter your email and password to access your company dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="manager@company.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Login
            </Button>
          </form>
        </Form>
        {attemptedLoginAndProfileFetch && !localStorage.getItem('currentCompanyId') && (
          <p className="mt-4 text-sm text-center text-yellow-600 dark:text-yellow-400">
            Login process initiated. If successful but you are not redirected,
            your company information might not be set up for this account.
            Consider signing up or contacting support.
          </p>
        )}
      </CardContent>
      <CardFooter className="flex flex-col space-y-2">
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
