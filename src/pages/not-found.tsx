import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

/** 404 in the Orbit style: big pale number, short title, two ways out. */
export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] w-full flex-col items-center justify-center gap-5 px-6 py-20 text-center">
      <p className="font-heading text-primary-200 text-7xl font-bold">404</p>
      <h1 className="text-2xl leading-8 font-semibold tracking-[-0.48px] lg:text-3xl">Page not found</h1>
      <p className="text-text-secondary max-w-md text-sm lg:text-base">
        The page you're looking for doesn't exist or has moved.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link to="/">Go to dashboard</Link>
        </Button>
        <Button variant="outline" onClick={() => window.history.back()}>
          Go back
        </Button>
      </div>
    </div>
  );
}
