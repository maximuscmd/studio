
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, ShieldPlus } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

const adminRequestSchema = z.object({
  companyName: z.string().min(2, "Company name is required."),
  companySector: z.string().min(2, "Company sector/field is required."),
  adminName: z.string().min(2, "Your full name is required."),
  adminEmail: z.string().email("Please enter a valid email address."),
  adminPhone: z.string().min(5, "A valid phone number is required."),
});

type AdminRequestValues = z.infer<typeof adminRequestSchema>;

export default function RequestAdminPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<AdminRequestValues>({
        resolver: zodResolver(adminRequestSchema),
        defaultValues: {
            companyName: '',
            companySector: '',
            adminName: '',
            adminEmail: '',
            adminPhone: '',
        },
    });

    const onSubmit = async (data: AdminRequestValues) => {
        setIsSubmitting(true);
        try {
            await addDoc(collection(db, 'adminRequests'), {
                ...data,
                createdAt: serverTimestamp(),
            });

            toast({
                title: 'Request Submitted Successfully',
                description: 'Your request to become an admin has been sent for approval. You will be notified via email.',
            });
            router.push('/portal');
        } catch (error) {
            console.error("Error submitting admin request: ", error);
            toast({
                title: 'Submission Failed',
                description: 'There was an error submitting your request. Please try again.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <ShieldPlus className="h-8 w-8 text-primary"/>
                        <div>
                            <CardTitle className="text-2xl font-bold text-primary">Request Admin Access</CardTitle>
                            <CardDescription>
                                Register your organization to start using the portal.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <FormField
                                control={form.control}
                                name="companyName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Company Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., PT Jaya Abadi" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="companySector"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Company Sector</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., General Contractor, IT Services, Manufacturing" {...field} />
                                        </FormControl>
                                         <FormDescription>What field does your company operate in?</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="adminName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Your Full Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., John Doe" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="adminEmail"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Your Email</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="e.g., john.doe@ptjaya.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="adminPhone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Your Phone Number</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., 08123456789" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <Button type="submit" className="w-full" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send Request
                            </Button>
                        </form>
                    </Form>
                </CardContent>
                <CardFooter className="flex justify-center p-4 border-t">
                    <Button variant="link" asChild>
                        <Link href="/portal">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Portal
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
