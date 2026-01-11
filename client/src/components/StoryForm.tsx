import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertStorySchema } from "@shared/schema";
import { useCreateStory, useJobStatus } from "@/hooks/use-stories";
import { motion } from "framer-motion";
import { Loader2, Sparkles, BookOpen, User, Lightbulb, Paintbrush, FileText } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const formSchema = insertStorySchema.extend({
  childAge: z.coerce.number().min(1, "Age must be at least 1").max(12, "Best for ages up to 12"),
  pageCount: z.coerce.number(),
});

type FormValues = z.infer<typeof formSchema>;

export function StoryForm() {
  const { mutate, isPending, activeJobId, onComplete, onFail } = useCreateStory();
  const { data: jobStatus } = useJobStatus(activeJobId, onComplete, onFail);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      childName: "",
      childAge: 5,
      hasSibling: false,
      themeCategory: "Behavioral guidance",
      specificProblem: "",
      interests: "",
      tone: "Gentle & comforting",
      pageCount: 20,
    },
  });

  function onSubmit(values: FormValues) {
    mutate(values);
  }

  const isGenerating = isPending || !!activeJobId;
  const rawProgress = jobStatus ? Math.round((jobStatus.currentStep / jobStatus.totalSteps) * 100) : 0;
  const progress = Math.min(100, Math.max(0, rawProgress));

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white/80 dark:bg-card/80 backdrop-blur-sm rounded-3xl shadow-xl shadow-primary/5 border border-white dark:border-border p-6 md:p-10">
      <Form {...form}>
        <motion.form 
          variants={container}
          initial="hidden"
          animate="show"
          onSubmit={form.handleSubmit(onSubmit)} 
          className="space-y-8"
        >
          <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="childName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-lg font-heading text-primary-foreground/90 bg-primary px-3 py-1 rounded-full inline-flex items-center gap-2 w-fit mb-2">
                    <User className="w-4 h-4" /> Child's Name
                  </FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g. Leo" 
                      className="h-12 rounded-xl text-lg border-2 border-muted focus-visible:ring-primary/20 focus-visible:border-primary transition-all bg-white dark:bg-background" 
                      data-testid="input-child-name"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription className="text-xs ml-1">Used for reference only - story uses a fictional character</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="childAge"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-lg font-heading text-secondary-foreground bg-secondary px-3 py-1 rounded-full inline-flex items-center gap-2 w-fit mb-2">
                    Age
                  </FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="5" 
                      className="h-12 rounded-xl text-lg border-2 border-muted focus-visible:ring-secondary/20 focus-visible:border-secondary transition-all bg-white dark:bg-background" 
                      data-testid="input-child-age"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription className="text-xs ml-1">Best for ages 3-7</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="hasSibling"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-xl border-2 border-muted p-4 bg-white/50 dark:bg-background/50">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="data-[state=checked]:bg-accent data-[state=checked]:border-accent w-6 h-6 rounded-md"
                      data-testid="checkbox-has-sibling"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="font-heading text-base cursor-pointer">
                      Includes a sibling/brother interaction?
                    </FormLabel>
                    <FormDescription>
                      Check this if the story should teach how to interact with a sibling.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="themeCategory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-heading text-lg">Theme Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl border-2 border-muted bg-white dark:bg-background text-base" data-testid="select-theme">
                        <SelectValue placeholder="Select a theme" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-xl border-2 border-muted">
                      <SelectItem value="Behavioral guidance">Behavioral guidance</SelectItem>
                      <SelectItem value="Motivation">Motivation & Courage</SelectItem>
                      <SelectItem value="Imagination & curiosity">Imagination & Curiosity</SelectItem>
                      <SelectItem value="Emotional regulation">Emotional Regulation</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-heading text-lg">Story Tone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl border-2 border-muted bg-white dark:bg-background text-base" data-testid="select-tone">
                        <SelectValue placeholder="Select a tone" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-xl border-2 border-muted">
                      <SelectItem value="Gentle & comforting">Gentle & comforting</SelectItem>
                      <SelectItem value="Encouraging & motivating">Encouraging & motivating</SelectItem>
                      <SelectItem value="Curious & imaginative">Curious & imaginative</SelectItem>
                      <SelectItem value="Silly & playful">Silly & playful</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="specificProblem"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-lg font-heading text-accent-foreground bg-accent px-3 py-1 rounded-full inline-flex items-center gap-2 w-fit mb-2">
                    <Lightbulb className="w-4 h-4" /> The Main Challenge
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. He gets upset when sharing toys, or is afraid of the dark..."
                      className="min-h-[100px] rounded-xl text-base border-2 border-muted focus-visible:ring-accent/20 focus-visible:border-accent transition-all bg-white dark:bg-background resize-none"
                      data-testid="textarea-problem"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe the specific situation or lesson you want the story to address.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <FormField
                control={form.control}
                name="interests"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-heading text-lg">Child's Interests (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g. Dinosaurs, Space, Cats, Trains" 
                        className="h-12 rounded-xl text-base border-2 border-muted bg-white dark:bg-background" 
                        data-testid="input-interests"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="pageCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-heading text-lg">Length</FormLabel>
                  <Select onValueChange={(val) => field.onChange(parseInt(val))} defaultValue={String(field.value)}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl border-2 border-muted bg-white dark:bg-background text-base" data-testid="select-page-count">
                        <SelectValue placeholder="Select pages" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-xl border-2 border-muted">
                      <SelectItem value="20">20 Pages</SelectItem>
                      <SelectItem value="24">24 Pages</SelectItem>
                      <SelectItem value="30">30 Pages</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          {isGenerating && jobStatus && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 p-6 rounded-2xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/10"
            >
              <div className="flex items-center gap-3">
                {jobStatus.status === 'generating_text' && (
                  <FileText className="w-5 h-5 text-primary animate-pulse" />
                )}
                {jobStatus.status === 'generating_images' && (
                  <Paintbrush className="w-5 h-5 text-secondary animate-pulse" />
                )}
                <span className="font-heading text-lg">{jobStatus.message}</span>
              </div>
              <Progress value={progress} className="h-3" data-testid="progress-bar" />
              <p className="text-sm text-muted-foreground text-center">
                Step {jobStatus.currentStep} of {jobStatus.totalSteps}
              </p>
            </motion.div>
          )}

          <motion.div variants={item} className="pt-4">
            <Button 
              type="submit" 
              disabled={isGenerating}
              className="w-full h-16 text-xl font-heading font-bold rounded-2xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 bg-gradient-to-r from-primary to-primary/80"
              data-testid="button-submit"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Creating your story...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-6 w-6 text-yellow-300" />
                  Generate Story PDF
                  <BookOpen className="ml-2 h-6 w-6 opacity-50" />
                </>
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground mt-4">
              {isGenerating 
                ? "Please wait while we create custom illustrations for each page." 
                : "This takes 2-3 minutes as we craft a custom story with illustrations."
              }
            </p>
          </motion.div>
        </motion.form>
      </Form>
    </div>
  );
}
