import { StoryForm } from "@/components/StoryForm";
import { motion } from "framer-motion";
import { Cloud, Sun, Stars } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen pb-20 overflow-x-hidden relative">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-blue-50/50 to-transparent -z-10" />
      <motion.div 
        animate={{ x: [0, 20, 0], y: [0, -10, 0] }} 
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-20 right-[10%] text-primary/10 -z-10"
      >
        <Cloud size={120} fill="currentColor" />
      </motion.div>
      <motion.div 
        animate={{ x: [0, -15, 0], y: [0, 10, 0] }} 
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute top-40 left-[5%] text-primary/5 -z-10"
      >
        <Cloud size={80} fill="currentColor" />
      </motion.div>
      <div className="absolute top-10 right-10 text-secondary/40 -z-10">
        <Sun size={80} className="animate-spin-slow" />
      </div>

      <div className="container px-4 pt-12 md:pt-20 mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10 md:mb-16 space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full text-sm font-bold text-primary mb-4 shadow-sm border border-white/50">
            <Stars className="w-4 h-4 text-secondary" />
            <span>AI-Powered Storytelling for Kids</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-heading font-bold text-foreground tracking-tight leading-tight">
            Kids Story <span className="text-primary">Generator</span>
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-xl mx-auto font-body leading-relaxed">
            Create a gentle, age-appropriate storybook customized for your child's specific needs and interests.
          </p>
        </motion.div>

        <StoryForm />
        
        {/* Footer info */}
        <div className="max-w-2xl mx-auto mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div className="space-y-2">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="font-heading font-bold text-xl">1</span>
            </div>
            <h3 className="font-heading font-bold text-lg">Describe</h3>
            <p className="text-sm text-muted-foreground">Tell us about your child and the lesson.</p>
          </div>
          <div className="space-y-2">
            <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="font-heading font-bold text-xl">2</span>
            </div>
            <h3 className="font-heading font-bold text-lg">Generate</h3>
            <p className="text-sm text-muted-foreground">AI crafts a custom story in seconds.</p>
          </div>
          <div className="space-y-2">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="font-heading font-bold text-xl">3</span>
            </div>
            <h3 className="font-heading font-bold text-lg">Download</h3>
            <p className="text-sm text-muted-foreground">Get a PDF ready for bedtime reading.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
