import PageTitle from '@/components/page-title';
import { RestockForm } from './components/restock-form';

export default function RestockWizardPage() {
  return (
    <div className="space-y-6">
      <PageTitle>Restock Wizard</PageTitle>
      <p className="text-muted-foreground">
        Leverage AI to get smart suggestions for restocking your inventory based on sales trends, 
        current stock levels, and storage capacity.
      </p>
      <RestockForm />
    </div>
  );
}
