import Link from "next/link";

export default function HomePage() {
  return (
    <main className="home">
      <h1>Looper</h1>
      <p>Choose a route to continue.</p>
      <div className="homeLinks">
        <Link href="/control">Open Control</Link>
        <Link href="/experience">Open Experience</Link>
      </div>
    </main>
  );
}
