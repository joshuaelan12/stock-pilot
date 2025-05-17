
import { redirect } from 'next/navigation';

export default function HomePage() {
  redirect('/signup');
  // This return is technically unreachable due to the redirect,
  // but good practice to have a return statement for a component.
  return null;
}
