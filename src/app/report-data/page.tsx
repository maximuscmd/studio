import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function ReportDataPage() {
  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center mb-8">
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Report Data</h1>
      </div>
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Report Information</CardTitle>
            <CardDescription>Manage your reports here.</CardDescription>
          </CardHeader>
          <CardContent>
            <p>This is where the report data will be displayed.</p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
