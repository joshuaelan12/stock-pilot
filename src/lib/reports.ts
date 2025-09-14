
import type { Product, Transaction } from '@/types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { utils, writeFile } from 'xlsx';
import { format } from 'date-fns';

const formatDate = (date: Date) => format(date, 'yyyy-MM-dd HH:mm:ss');
const today = () => format(new Date(), 'yyyy-MM-dd');

// --- PDF Generation ---

const createPdf = (companyName: string, title: string) => {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(20);
  doc.text(companyName, 14, 22);
  doc.setFontSize(12);
  doc.text(title, 14, 30);
  doc.setFontSize(8);
  doc.text(`Report Generated: ${formatDate(new Date())}`, 14, 36);

  return doc;
};

export const generateInventoryReport = (
  products: Product[],
  formatType: 'pdf' | 'excel',
  companyName: string
) => {
  const title = 'Inventory Status Report';
  const headers = ['Name', 'Category', 'Price', 'Stock'];
  const body = products.map(p => [
    p.name,
    p.category || 'N/A',
    `$${p.price.toFixed(2)}`,
    p.stock,
  ]);
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);

  if (formatType === 'pdf') {
    const doc = createPdf(companyName, title);
    autoTable(doc, {
      head: [headers],
      body: body,
      startY: 40,
      theme: 'grid',
      headStyles: { fillColor: [22, 163, 74] }, // Primary color
    });
    
    const finalY = (doc as any).lastAutoTable.finalY;
    doc.setFontSize(10);
    doc.text(`Total Products: ${products.length}`, 14, finalY + 10);
    doc.text(`Total Stock Units: ${totalStock}`, 14, finalY + 16);
    doc.text(`Total Inventory Value: $${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, finalY + 22);

    doc.save(`Inventory_Report_${today()}.pdf`);
  } else {
    const summary = [['Total Products', products.length], ['Total Stock Units', totalStock], ['Total Inventory Value', totalValue]];
    const ws = utils.json_to_sheet(products.map(p => ({
        Name: p.name,
        Category: p.category || 'N/A',
        Price: p.price,
        Stock: p.stock,
        'Value': p.price * p.stock,
    })));
    utils.sheet_add_aoa(ws, [[]], { origin: -1 }); // Add a blank row
    utils.sheet_add_aoa(ws, [['Summary']], { origin: -1 });
    utils.sheet_add_json(ws, summary.map(r => ({'Metric': r[0], 'Value': r[1]})), { origin: -1, skipHeader: true });

    ws['!cols'] = [{wch: 30}, {wch: 20}, {wch: 10}, {wch: 10}, {wch: 15}];
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Inventory');
    writeFile(wb, `Inventory_Report_${today()}.xlsx`);
  }
};

export const generateSalesReport = (
  sales: Transaction[],
  formatType: 'pdf' | 'excel',
  companyName: string
) => {
    const title = 'Sales Report';
    const headers = ['Date', 'Product', 'Quantity', 'Amount'];
    const body = sales.map(s => [
        format(new Date(s.timestamp), 'yyyy-MM-dd HH:mm'),
        s.productName,
        s.quantity,
        `$${(s.amount ?? 0).toFixed(2)}`,
    ]);
    const totalRevenue = sales.reduce((sum, s) => sum + (s.amount ?? 0), 0);
    const totalItemsSold = sales.reduce((sum, s) => sum + s.quantity, 0);

    if (formatType === 'pdf') {
        const doc = createPdf(companyName, title);
        autoTable(doc, {
            head: [headers],
            body: body,
            startY: 40,
            theme: 'grid',
            headStyles: { fillColor: [22, 163, 74] },
        });

        const finalY = (doc as any).lastAutoTable.finalY;
        doc.setFontSize(10);
        doc.text(`Total Transactions: ${sales.length}`, 14, finalY + 10);
        doc.text(`Total Items Sold: ${totalItemsSold}`, 14, finalY + 16);
        doc.text(`Total Revenue: $${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, finalY + 22);

        doc.save(`Sales_Report_${today()}.pdf`);
    } else {
        const summary = [['Total Transactions', sales.length], ['Total Items Sold', totalItemsSold], ['Total Revenue', totalRevenue]];
        const ws = utils.json_to_sheet(sales.map(s => ({
            Date: format(new Date(s.timestamp), 'yyyy-MM-dd HH:mm'),
            Product: s.productName,
            Quantity: s.quantity,
            Amount: s.amount ?? 0,
        })));

        utils.sheet_add_aoa(ws, [[]], { origin: -1 });
        utils.sheet_add_aoa(ws, [['Summary']], { origin: -1 });
        utils.sheet_add_json(ws, summary.map(r => ({'Metric': r[0], 'Value': r[1]})), { origin: -1, skipHeader: true });

        ws['!cols'] = [{wch: 20}, {wch: 30}, {wch: 10}, {wch: 15}];
        const wb = utils.book_new();
        utils.book_append_sheet(wb, ws, 'Sales');
        writeFile(wb, `Sales_Report_${today()}.xlsx`);
    }
}
