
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
import { loginUser } from '@/app/auth/actions';
import { useState, useEffect } from 'react';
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
  const [attemptedLogin, setAttemptedLogin] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(data: LoginFormValues) {
    setIsSubmitting(true);
    setAttemptedLogin(false); // Reset on new submit
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);

    const result = await loginUser(formData); 
    
    if (result.success && result.user) {
      // Firebase login was successful. Now, try to get company details from localStorage.
      // These should have been set by the SignupPage or a previous login.
      const companyId = localStorage.getItem('currentCompanyId');
      const companyName = localStorage.getItem('currentCompanyName');

      if (companyId && companyId.startsWith('comp_') && companyName && companyName.length >= 2) {
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${companyName}! Redirecting to dashboard...`,
        });
        // localStorage items are already set, or re-set if needed (though loginUser doesn't return them)
        console.log('LoginPage: Using company details from localStorage:', { companyId, companyName });
        router.push('/'); 
      } else {
        // Firebase login successful, but no valid company details in localStorage.
        // This might happen if user cleared localStorage or signup flow was interrupted.
        console.warn('LoginPage: Firebase login successful, but company details not found or invalid in localStorage.');
        toast({
          title: 'Login Successful, Action Required',
          description: 'Logged in, but company details are missing. If this is your first login after signup, this is normal. If you have existing data, please contact support or try signing up again to re-associate company details.',
          variant: 'default', // Not necessarily destructive, but informative
          duration: 10000, // Longer duration for this important message
        });
        setAttemptedLogin(true); // Indicate login was attempted, to show specific message below form if needed.
        // Don't redirect to dashboard, user needs to resolve company info.
        // Potentially, redirect to a "complete profile" or "select company" page if one existed.
        // For now, they stay on login page with a message.
      }
    } else {
      const errorMessage = typeof result.error === 'string' 
        ? result.error 
        : (result.error && (result.error.email?.[0] || result.error.password?.[0])) || 'Invalid email or password. Please try again.';
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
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
        {attemptedLogin && !localStorage.getItem('currentCompanyId') && (
          <p className="mt-4 text-sm text-center text-yellow-600 dark:text-yellow-400">
            Login successful, but company information is not set up for this account in this browser.
            Please ensure you have completed the signup process fully.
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
