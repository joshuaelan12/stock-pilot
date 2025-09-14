
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, PackagePlus, ShoppingCart, Search, History } from 'lucide-react';
import { format } from 'date-fns';
import type { Transaction } from '@/types';
import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getTransactions } from '@/app/products/actions';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function ActivityLogPage() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    const storedCompanyId = localStorage.getItem('currentCompanyId');
    if (storedCompanyId) {
      setCurrentCompanyId(storedCompanyId);
    } else {
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    if (currentCompanyId) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const transactionsData = await getTransactions(currentCompanyId);
          setTransactions(transactionsData);
        } catch (error) {
          console.error("ActivityLogPage: Error fetching transactions", error);
          toast({
            title: 'Error Fetching Activities',
            description: 'Could not load the transaction history.',
            variant: 'destructive',
          });
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [currentCompanyId, toast]);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter(tx => filterType === 'all' || tx.type === filterType)
      .filter(tx => 
        searchQuery === '' || 
        tx.productName.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [transactions, filterType, searchQuery]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageTitle>Activity Log</PageTitle>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle>Activity Log</PageTitle>
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>A complete log of all sales and restocks for your company.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative w-full sm:w-2/3 md:w-1/2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by product name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="sale">Sales</SelectItem>
                <SelectItem value="restock">Restocks</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <ScrollArea className="h-[calc(100vh-350px)]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.length > 0 ? (
                    filteredTransactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>
                          {tx.type === 'sale' ? <ShoppingCart className="h-5 w-5 text-red-500" /> : <PackagePlus className="h-5 w-5 text-green-500" />}
                        </TableCell>
                        <TableCell className="font-medium">{tx.productName}</TableCell>
                        <TableCell>
                          <span className={`capitalize px-2 py-1 text-xs rounded-full ${tx.type === 'sale' ? 'bg-red-500/10 text-red-700 dark:text-red-400' : 'bg-green-500/10 text-green-700 dark:text-green-400'}`}>
                            {tx.type}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">{tx.quantity}</TableCell>
                        <TableCell className="text-right">{tx.amount ? `$${tx.amount.toFixed(2)}` : '-'}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {format(new Date(tx.timestamp), "MMM d, yyyy HH:mm")}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <History className="h-12 w-12 text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">No activities found.</p>
                          <p className="text-xs text-muted-foreground">
                            {searchQuery || filterType !== 'all' ? 'Try adjusting your filters.' : 'Your transaction history will appear here.'}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
