import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

// Infer types directly from the route schema
type CreateStoryInput = z.infer<typeof api.stories.create.input>;
type StoryResponse = z.infer<typeof api.stories.create.responses[201]>;

export function useCreateStory() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (data: CreateStoryInput) => {
      const res = await fetch(api.stories.create.path, {
        method: api.stories.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        // Handle explicit validation error from backend
        if (res.status === 400) {
          const error = api.stories.create.responses[400].parse(await res.json());
          throw new Error(error.message || "Please check your inputs.");
        }
        // Handle server error
        if (res.status === 500) {
           const error = api.stories.create.responses[500].parse(await res.json());
           throw new Error(error.message || "Something went wrong on our end.");
        }
        throw new Error("Failed to generate story. Please try again.");
      }

      return api.stories.create.responses[201].parse(await res.json());
    },
    onSuccess: (story) => {
      toast({
        title: "Story Created!",
        description: "Your personalized story is ready for download.",
      });
      // Navigate to success page with the new story ID
      setLocation(`/story/${story.id}/ready`);
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function getStoryPdfUrl(id: number) {
  return buildUrl(api.stories.getPdf.path, { id });
}
