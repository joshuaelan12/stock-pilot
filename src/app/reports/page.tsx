
'use client';

import { useState, useEffect } from 'react';
import { Loader2, FileDown, AlertTriangle, Calendar as CalendarIcon } from 'lucide-react';
import PageTitle from '@/components/page-title';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Product, Transaction } from '@/types';
import { getProducts, getTransactions } from '@/app/products/actions';
import { generateInventoryReport, generateSalesReport } from '@/lib/reports';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, startOfMonth, startOfYear, subDays } from 'date-fns';
import type { DateRange } from 'react-day-picker';

export default function ReportsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentCompanyName, setCurrentCompanyName] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const { toast } = useToast();

  useEffect(() => {
    const companyId = localStorage.getItem('currentCompanyId');
    const companyName = localStorage.getItem('currentCompanyName');
    if (companyId && companyName) {
      setCurrentCompanyId(companyId);
      setCurrentCompanyName(companyName);
    } else {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentCompanyId) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const [productsData, transactionsData] = await Promise.all([
            getProducts(currentCompanyId),
            getTransactions(currentCompanyId),
          ]);
          setProducts(productsData);
          setTransactions(transactionsData);
        } catch (error) {
          console.error("ReportsPage: Error fetching data", error);
          toast({
            title: 'Error Fetching Data',
            description: 'Could not load the necessary data for report generation.',
            variant: 'destructive',
          });
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [currentCompanyId, toast]);

  const handleGenerateGeneralReport = async (
    reportType: 'inventory' | 'sales',
    format: 'pdf' | 'excel'
  ) => {
    setIsGenerating(true);
    toast({
      title: 'Generating Report',
      description: `Your ${reportType} report is being prepared as a ${format.toUpperCase()} file.`,
    });

    try {
      await new Promise(resolve => setTimeout(resolve, 50));

      if (reportType === 'inventory') {
        generateInventoryReport(products, format, currentCompanyName || 'Your Company');
      } else if (reportType === 'sales') {
        generateSalesReport(transactions.filter(t => t.type === 'sale'), format, currentCompanyName || 'Your Company');
      }
    } catch (error) {
      console.error(`Error generating ${reportType} report:`, error);
      toast({
        title: 'Generation Failed',
        description: `There was an error creating the ${reportType} report.`,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateDateRangeReport = async (format: 'pdf' | 'excel') => {
    if (!dateRange || !dateRange.from || !dateRange.to) {
      toast({
        title: 'Date Range Required',
        description: 'Please select a valid start and end date.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    toast({
      title: 'Generating Dated Report',
      description: `Your sales report is being prepared as a ${format.toUpperCase()} file.`,
    });

    try {
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const filteredSales = transactions.filter(t => {
        if (t.type !== 'sale') return false;
        const txDate = new Date(t.timestamp);
        return txDate >= dateRange.from! && txDate <= dateRange.to!;
      });

      generateSalesReport(filteredSales, format, currentCompanyName || 'Your Company', dateRange);

    } catch (error) {
      console.error('Error generating date range sales report:', error);
       toast({
        title: 'Generation Failed',
        description: 'There was an error creating the date-range sales report.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  }

  if (!currentCompanyId && !isLoading) {
    return (
      <div className="space-y-6">
        <PageTitle>Reports</PageTitle>
         <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-destructive" />
              Company Not Found
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>
              Please log in to access and generate reports for your company.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageTitle>Download Reports</PageTitle>
      <p className="text-muted-foreground">
        Generate and download detailed reports for your inventory and sales data in PDF or Excel format.
      </p>

      {isLoading ? (
        <div className="flex items-center text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          <span>Loading company data for reports...</span>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Inventory Report</CardTitle>
              <CardDescription>
                A detailed snapshot of all products, including their current stock levels, prices, and categories.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button
                onClick={() => handleGenerateGeneralReport('inventory', 'pdf')}
                disabled={isGenerating || products.length === 0}
              >
                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Download PDF
              </Button>
              <Button
                variant="outline"
                onClick={() => handleGenerateGeneralReport('inventory', 'excel')}
                disabled={isGenerating || products.length === 0}
              >
                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Download Excel
              </Button>
            </CardContent>
             {products.length === 0 && !isLoading && (
              <CardContent>
                <p className="text-sm text-muted-foreground">No product data available to generate a report.</p>
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Full Sales Report</CardTitle>
              <CardDescription>
                A complete log of all sales transactions, including product, quantity, sale amount, and date.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button
                onClick={() => handleGenerateGeneralReport('sales', 'pdf')}
                disabled={isGenerating || transactions.filter(t => t.type === 'sale').length === 0}
              >
                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Download PDF
              </Button>
              <Button
                variant="outline"
                onClick={() => handleGenerateGeneralReport('sales', 'excel')}
                disabled={isGenerating || transactions.filter(t => t.type === 'sale').length === 0}
              >
                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Download Excel
              </Button>
            </CardContent>
             {transactions.filter(t => t.type === 'sale').length === 0 && !isLoading && (
              <CardContent>
                <p className="text-sm text-muted-foreground">No sales data available to generate a report.</p>
              </CardContent>
            )}
          </Card>
          
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Custom Date Range Sales Report</CardTitle>
              <CardDescription>
                Generate a sales report for a specific period. Select a date range below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          variant={"outline"}
                          className={cn(
                            "w-[300px] justify-start text-left font-normal",
                            !dateRange && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dateRange?.from ? (
                            dateRange.to ? (
                              <>
                                {format(dateRange.from, "LLL dd, y")} -{" "}
                                {format(dateRange.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(dateRange.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={dateRange?.from}
                          selected={dateRange}
                          onSelect={setDateRange}
                          numberOfMonths={2}
                        />
                      </PopoverContent>
                    </Popover>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setDateRange({ from: new Date(), to: new Date() })}>Today</Button>
                        <Button variant="outline" size="sm" onClick={() => setDateRange({ from: subDays(new Date(), 6), to: new Date() })}>Last 7 Days</Button>
                        <Button variant="outline" size="sm" onClick={() => setDateRange({ from: subDays(new Date(), 29), to: new Date() })}>Last 30 Days</Button>
                        <Button variant="outline" size="sm" onClick={() => setDateRange({ from: startOfMonth(new Date()), to: new Date() })}>This Month</Button>
                        <Button variant="outline" size="sm" onClick={() => setDateRange({ from: startOfYear(new Date()), to: new Date() })}>This Year</Button>
                    </div>
                </div>

                <div className="flex gap-4">
                    <Button
                        onClick={() => handleGenerateDateRangeReport('pdf')}
                        disabled={isGenerating || !dateRange?.from || !dateRange?.to}
                    >
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                        Download PDF
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => handleGenerateDateRangeReport('excel')}
                        disabled={isGenerating || !dateRange?.from || !dateRange?.to}
                    >
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                        Download Excel
                    </Button>
                </div>
                 {transactions.filter(t => t.type === 'sale').length === 0 && !isLoading && (
                  <div>
                    <p className="text-sm text-muted-foreground">No sales data available to generate a report.</p>
                  </div>
                )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

    