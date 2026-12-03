import { Hero } from '@/components/site/02-hero/Hero';
import { Body } from '@/components/site/03-body/Body';

export default function Home() {
  return (
    <main className="home">
      <div className="home-orbits" aria-hidden="true">
        <span className="home-orbit orbit-intro" />
        <span className="home-orbit orbit-catalog" />
      </div>
      <Hero />
      <Body />
    </main>
  );
}
