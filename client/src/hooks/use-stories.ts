import { useMutation, useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useState, useCallback } from "react";
import type { JobStatus } from "@shared/schema";

type CreateStoryInput = z.infer<typeof api.stories.create.input>;

export function useCreateStory() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: async (data: CreateStoryInput) => {
      const res = await fetch(api.stories.create.path, {
        method: api.stories.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.stories.create.responses[400].parse(await res.json());
          throw new Error(error.message || "Please check your inputs.");
        }
        if (res.status === 500) {
          const error = api.stories.create.responses[500].parse(await res.json());
          throw new Error(error.message || "Something went wrong on our end.");
        }
        throw new Error("Failed to start story generation. Please try again.");
      }

      const result = await res.json();
      return result as { jobId: string };
    },
    onSuccess: (data) => {
      setActiveJobId(data.jobId);
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const clearJob = useCallback(() => {
    setActiveJobId(null);
  }, []);

  const onComplete = useCallback((storyId: number) => {
    toast({
      title: "Story Created!",
      description: "Your personalized story is ready for download.",
    });
    setActiveJobId(null);
    setLocation(`/story/${storyId}/ready`);
  }, [toast, setLocation]);

  const onFail = useCallback((error: string) => {
    toast({
      title: "Generation Failed",
      description: error || "Something went wrong. Please try again.",
      variant: "destructive",
    });
    setActiveJobId(null);
  }, [toast]);

  return {
    mutate: startMutation.mutate,
    isPending: startMutation.isPending,
    activeJobId,
    clearJob,
    onComplete,
    onFail,
  };
}

export function useJobStatus(jobId: string | null, onComplete: (storyId: number) => void, onFail: (error: string) => void) {
  return useQuery<JobStatus>({
    queryKey: ['/api/stories/job', jobId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.stories.getJobStatus.path, { jobId: jobId! }));
      if (!res.ok) throw new Error("Failed to fetch job status");
      return res.json();
    },
    enabled: !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === 'completed') {
        if (data.storyId) {
          setTimeout(() => onComplete(data.storyId!), 100);
        }
        return false;
      }
      if (data?.status === 'failed') {
        setTimeout(() => onFail(data.error || 'Unknown error'), 100);
        return false;
      }
      return 2000;
    },
  });
}

export function getStoryPdfUrl(id: number) {
  return buildUrl(api.stories.getPdf.path, { id });
}
