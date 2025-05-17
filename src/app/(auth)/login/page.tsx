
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
import { useState } from 'react';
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

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(data: LoginFormValues) {
    setIsSubmitting(true);
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);

    const result = await loginUser(formData); 
    
    if (result.success && result.user) {
      const companyId = result.user.companyId;
      const companyName = result.user.companyName;

      // Stricter check for companyId and companyName before proceeding
      if (companyId && companyId.startsWith('comp_') && companyName && companyName.length >= 2) {
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${companyName}! Redirecting to dashboard...`,
        });
        localStorage.setItem('currentCompanyId', companyId);
        localStorage.setItem('currentCompanyName', companyName);
        console.log('LoginPage: Stored to localStorage:', { companyId, companyName });
        router.push('/'); 
      } else {
        // This case indicates an issue with the user data returned from the server action
        console.error('LoginPage: Invalid company data from loginUser action:', result.user);
        toast({
          title: 'Login Error',
          description: 'Failed to retrieve valid company information. Please try again or contact support.',
          variant: 'destructive',
        });
        setIsSubmitting(false); // Ensure submit button is re-enabled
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
      setIsSubmitting(false);
    }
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
