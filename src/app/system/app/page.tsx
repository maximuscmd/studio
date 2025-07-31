
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Check, ChevronsUpDown, DollarSign, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { currencies } from '@/lib/categories';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

export default function AppSettingsPage() {
    const [selectedCurrency, setSelectedCurrency] = useState('IDR');
    const [open, setOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleSave = () => {
        setIsSaving(true);
        // In a real app, you would save this to your settings context or database.
        setTimeout(() => {
            toast({
                title: "Settings Saved",
                description: `Default currency set to ${selectedCurrency}.`,
            });
            setIsSaving(false);
        }, 1000);
    };

    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/system" passHref>
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">App Settings</h1>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Application Settings</CardTitle>
                    <CardDescription>
                        Manage general settings for the application.
                    </CardDescription>
                </CardHeader>
                <CardContent className="max-w-md space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="default-currency">Default Currency</Label>
                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger asChild>
                                <Button
                                    id="default-currency"
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={open}
                                    className="w-full justify-between"
                                >
                                    {selectedCurrency
                                        ? currencies.find((currency) => currency.value === selectedCurrency)?.label
                                        : "Select currency..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                <Command>
                                    <CommandInput placeholder="Search currency..." />
                                    <CommandList>
                                        <CommandEmpty>No currency found.</CommandEmpty>
                                        <CommandGroup>
                                            {currencies.map((currency) => (
                                                <CommandItem
                                                    key={currency.value}
                                                    value={currency.label}
                                                    onSelect={(currentLabel) => {
                                                        const selectedValue = currencies.find(c => c.label.toLowerCase() === currentLabel.toLowerCase())?.value;
                                                        if (selectedValue) {
                                                            setSelectedCurrency(
                                                                selectedValue === selectedCurrency ? '' : selectedValue
                                                            );
                                                        }
                                                        setOpen(false);
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            selectedCurrency === currency.value ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {currency.label}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                        <p className="text-sm text-muted-foreground">
                           This currency will be used as the default for new expense reports.
                        </p>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <DollarSign className="mr-2 h-4 w-4" />}
                        {isSaving ? 'Saving...' : 'Save Currency Setting'}
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
