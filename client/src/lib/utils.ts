import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInitials(fullName: string | undefined | null): string {
  if (!fullName || fullName.trim() === "") {
    return "??";
  }

  const words = fullName.trim().split(/\s+/).filter(word => word.length > 0);
  
  if (words.length === 0) {
    return "??";
  }
  
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  
  if (words.length === 1) {
    if (words[0].length >= 2) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return (words[0][0] + words[0][0]).toUpperCase();
  }
  
  return "??";
}
