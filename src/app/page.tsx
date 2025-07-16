
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Users, Wrench, Edit } from "lucide-react";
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
      description: "View and generate old reports.",
      href: "/report-data",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
     {
      title: "Report Input",
      description: "Input new activity reports.",
      href: "/report-input",
      icon: <Edit className="w-8 h-8 text-primary" />,
    },
  ];

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center mb-8">
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Dashboard</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.href}>
            <Card className="hover:shadow-lg transition-shadow duration-300 h-full">
              <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                <div className="bg-primary/10 p-3 rounded-full">
                  {feature.icon}
                </div>
                <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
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

    