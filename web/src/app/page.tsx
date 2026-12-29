import { redirect } from 'next/navigation';
// Launches is the front page: the city is about to triple, so what opens next comes first.
export default function Home() { redirect('/launches'); }
