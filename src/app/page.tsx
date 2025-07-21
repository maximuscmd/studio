
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Wrench, FileText, Image as ImageIcon, Receipt, FileStack } from "lucide-react";
import Link from "next/link";

export default function Home() {
  const features = [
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
      title: "Report Data",
      description: "Create and manage reports.",
      href: "/report-data",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
    {
      title: "Expense Report",
      description: "Manage your expense reports.",
      href: "/expense-report",
      icon: <Receipt className="w-8 h-8 text-primary" />,
    },
    {
      title: "Expense Job Report",
      description: "Manage expense job reports.",
      href: "/expense-job-report",
      icon: <FileStack className="w-8 h-8 text-primary" />,
    },
     {
      title: "General Collection",
      description: "View the general collection.",
      href: "/gallery",
      icon: <ImageIcon className="w-8 h-8 text-primary" />,
    },
  ];

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center mb-8 gap-3">
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">SOLNA</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {features.map((feature) => (
          <Link 
            href={feature.href} 
            key={feature.href} 
            className="focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
          >
            <Card className="hover:shadow-lg transition-shadow duration-300 h-full">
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
  );
}
