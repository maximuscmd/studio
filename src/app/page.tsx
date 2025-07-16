import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Coffee } from "lucide-react";

export default function Home() {
  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center mb-8">
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Dashboard</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="bg-accent text-accent-foreground p-3 rounded-full">
                <Coffee className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="font-headline">Selamat Datang</CardTitle>
                <CardDescription>Ini adalah halaman utama baru Anda.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p>Mulai bangun aplikasi Anda dengan mengedit file ini.</p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
