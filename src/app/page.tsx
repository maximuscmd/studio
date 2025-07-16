import { ColorPaletteGenerator } from "@/components/color-palette-generator";
import { DynamicPageCreator } from "@/components/dynamic-page-creator";
import { FontSuggester } from "@/components/font-suggester";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { FilePlus2, Palette, Type } from "lucide-react";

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
                <Palette className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="font-headline">Color Palette Generator</CardTitle>
                <CardDescription>Generate a color palette using AI.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ColorPaletteGenerator />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
               <div className="bg-accent text-accent-foreground p-3 rounded-full">
                <Type className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="font-headline">Font Suggester</CardTitle>
                <CardDescription>Get font suggestions from AI.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <FontSuggester />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="bg-accent text-accent-foreground p-3 rounded-full">
                <FilePlus2 className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="font-headline">Dynamic Page Creator</CardTitle>
                <CardDescription>Create a new blank page.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <DynamicPageCreator />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
