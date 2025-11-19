import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";

interface LoadingDialogProps {
  open: boolean;
  title: string;
  description: string;
  progress?: number;
  showProgress?: boolean;
}

export function LoadingDialog({ 
  open, 
  title, 
  description, 
  progress = 0,
  showProgress = false 
}: LoadingDialogProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {showProgress && (
          <div className="space-y-2">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-muted-foreground text-center">
              {Math.round(progress)}%
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
