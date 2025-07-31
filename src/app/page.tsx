
'use client';

import { useRef, useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Users, Wrench, FileText, Image as ImageIcon, DollarSign, Upload, ShieldCheck, LogOut, FileArchive, ListChecks, Server, UserCircle, UserPlus, History, UserCog, AlertCircle, Building, UserCheck } from "lucide-react";
import Link from "next/link";
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { BrandingDialog } from '@/components/branding-dialog';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useRegistrationRequests } from '@/contexts/registration-request-context';

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [isBrandingDialogOpen, setIsBrandingDialogOpen] = useState(false);
  const { branding, logo, setLogo, loading: brandingLoading } = useBranding();
  const { authenticatedTechnician, authenticatedClient, isAdmin, logout, loading: authLoading } = useAuth();
  const { requests, loading: requestsLoading } = useRegistrationRequests();


  // This will be removed, but for now, it's a simple redirect guard
  useEffect(() => {
    if (!authLoading && !authenticatedTechnician && !isAdmin && !authenticatedClient) {
      router.push('/auth/technician');
    }
  }, [authLoading, authenticatedTechnician, isAdmin, authenticatedClient, router]);

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setLogo(base64String);
        toast({
          title: "Logo Updated",
          description: "Your company logo has been successfully updated.",
        });
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a valid image file.",
        variant: "destructive",
      });
    }
  };
  
  const userUsesDefaultPassword = 
    (authenticatedTechnician && authenticatedTechnician.securityCode === 'solna1234') ||
    (authenticatedClient && authenticatedClient.contact.securityCode === 'solna1234');


  const profileFeature = {
    title: "My Profile",
    description: "Edit your personal information and password.",
    href: "/profile/edit",
    icon: <UserCog className="w-8 h-8 text-primary" />,
    badge: userUsesDefaultPassword ? <AlertCircle className="text-destructive" title="Default password in use!" /> : undefined,
  };


  const adminFeaturesBase = [
    {
      title: "Client Data",
      description: "Manage your client information.",
      href: "/client-data",
      icon: <Users className="w-8 h-8 text-primary" />,
    },
    {
      title: "Engineer Data",
      description: "Access and manage engineer data.",
      href: "/engineer-data",
      icon: <Wrench className="w-8 h-8 text-primary" />,
    },
     {
      title: "Job Report",
      description: "Manage and create service reports.",
      href: "/report-data/overview",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
     {
      title: "Registration Approvals",
      description: "Approve new user registrations.",
      href: "/approvals",
      icon: <UserCheck className="w-8 h-8 text-primary" />,
      badgeContent: requests.length > 0 ? requests.length : undefined,
    },
    {
      title: "Expense Report",
      description: "Track job-related expenses.",
      href: "/expense-report/overview",
      icon: <DollarSign className="w-8 h-8 text-primary" />,
    },
    {
      title: "History",
      description: "View repair history and maintenance logs.",
      href: "/maintenance",
      icon: <History className="w-8 h-8 text-primary" />,
    },
     {
      title: "Register User",
      description: "Create a new user account.",
      href: "/auth/register",
      icon: <UserPlus className="w-8 h-8 text-primary" />,
    },
     {
      title: "Login Portal",
      description: "Login page for all users.",
      href: "/portal",
      icon: <UserCircle className="w-8 h-8 text-primary" />,
    },
  ];

  const systemAdminFeature = {
    title: "System",
    description: "Manage system settings and data.",
    href: "/system",
    icon: <Server className="w-8 h-8 text-primary" />,
  };
  
  const getAdminFeatures = () => {
    let features = [...adminFeaturesBase];
    // Check if the logged-in user is the specific system admin 'admin'
    if (authenticatedTechnician?.username === 'admin@solna') {
      features.push(systemAdminFeature);
    }
    return features;
  };
  
  const adminFeatures = getAdminFeatures();


  const technicianFeatures = [
    profileFeature,
    {
      title: "Job Report",
      description: "View and manage your service reports.",
      href: "/report-data/overview",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
    {
      title: "Expense Report",
      description: "Create and manage expense reports.",
      href: "/expense-report/overview",
      icon: <DollarSign className="w-8 h-8 text-primary" />,
    },
     {
      title: "Client Data",
      description: "View and manage clients.",
      href: "/client-data",
      icon: <Users className="w-8 h-8 text-primary" />,
    },
  ];
  
  const clientFeatures = [
    profileFeature,
    {
      title: "Reports to Me",
      description: "View all job reports for your company.",
      href: "/report-data/overview",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
  ];

  if (authLoading || (!authenticatedTechnician && !isAdmin && !authenticatedClient)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <Loader2 className="h-16 w-16 animate-spin" />
      </main>
    );
  }
  
  const getFeatures = () => {
    if (isAdmin) return adminFeatures;
    if (authenticatedTechnician) return technicianFeatures;
    if (authenticatedClient) return clientFeatures;
    return [];
  };
  const features = getFeatures();

  const getWelcomeName = () => {
    if (authenticatedTechnician) {
      const role = authenticatedTechnician.role === 'admin' ? 'Admin' : 'Teknisi';
      return `${authenticatedTechnician.firstName} ${role}`;
    }
    if (authenticatedClient) {
        return `${authenticatedClient.contact.firstName} Client`;
    }
    return '';
  };
  const welcomeName = getWelcomeName();

  return (
    <>
      <BrandingDialog isOpen={isBrandingDialogOpen} onClose={() => setIsBrandingDialogOpen(false)} />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-4">
            {isAdmin && (
               <div
                className="w-20 h-20 flex items-center justify-center bg-muted rounded-md cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                title="Click to upload logo"
                >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                />
                {logo ? (
                    <Image
                    src={logo}
                    alt="Company Logo"
                    width={80}
                    height={80}
                    className="rounded-md object-contain"
                    />
                ) : (
                    <Upload className="w-8 h-8 text-muted-foreground" />
                )}
                </div>
            )}
            <div className="flex items-center gap-2">
              {!brandingLoading && (
                <h1 
                  onClick={() => isAdmin && setIsBrandingDialogOpen(true)}
                  className={`font-headline tracking-tight ${isAdmin ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                  title={isAdmin ? "Customize Branding" : ""}
                  style={{
                    fontSize: `${branding.fontSize}px`,
                    color: branding.color,
                    fontFamily: `'${branding.fontFamily}', sans-serif`,
                  }}
                >
                  {branding.text}
                </h1>
              )}
            </div>
          </div>
           <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold">Welcome, {welcomeName}!</p>
              <p className="text-sm text-muted-foreground">Ready to start your day?</p>
            </div>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {features.map((feature) => (
            <Link 
              href={feature.href} 
              key={feature.href} 
              className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg relative"
            >
              <Card className="hover:shadow-lg transition-shadow duration-300 h-full">
                {(feature.badge || feature.badgeContent) && (
                    <div className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                        {feature.badge || feature.badgeContent}
                    </div>
                )}
                <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                  <div className="bg-primary/10 p-3 rounded-full">
                    {feature.icon}
                  </div>
                  <CardTitle className="font-headline text-xl text-primary">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
