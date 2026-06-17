import Image from "next/image";
import BrandLogo from "./components/BrandLogo";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <BrandLogo size="md" />
        <div className="flex mt-3 flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <p>Tells us what you sell, how you sell it, and how you want to price it - and we help you turn that into something your sales team can actually use to put quotes in front of customers.</p>
        </div>
      </main>
    </div>
  );
}
