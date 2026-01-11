import { useEffect } from "react";
import { Link, useRoute } from "wouter";
import { getStoryPdfUrl } from "@/hooks/use-stories";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Download, RefreshCw, CheckCircle2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Success() {
  const [match, params] = useRoute("/story/:id/ready");
  const storyId = params ? parseInt(params.id) : 0;

  useEffect(() => {
    // Fire confetti on mount
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults, 
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults, 
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  if (!match) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-100 rounded-full blur-3xl opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-yellow-100 rounded-full blur-3xl opacity-60" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg w-full bg-white rounded-3xl shadow-xl shadow-primary/10 border border-white p-8 md:p-12 text-center"
      >
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
          className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <CheckCircle2 className="w-12 h-12" />
        </motion.div>

        <h1 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4">
          Story Ready!
        </h1>
        
        <p className="text-lg text-muted-foreground mb-8">
          We've crafted a special story just for you. It's ready to be read.
        </p>

        <div className="space-y-4">
          <a 
            href={getStoryPdfUrl(storyId)} 
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full"
          >
            <Button className="w-full h-14 text-lg font-heading font-bold rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-1 transition-all">
              <Download className="mr-2 w-5 h-5" /> Download PDF
            </Button>
          </a>
          
          <Link href="/">
            <Button variant="outline" className="w-full h-14 text-lg font-heading font-semibold rounded-2xl border-2 border-muted hover:bg-muted/50 hover:text-foreground">
              <RefreshCw className="mr-2 w-5 h-5" /> Create Another Story
            </Button>
          </Link>
        </div>

        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          Made with <Heart className="w-4 h-4 text-red-400 fill-red-400" /> for curious minds
        </div>
      </motion.div>
    </div>
  );
}
