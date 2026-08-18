import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import React from "react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function hexWithOpacity(hex: string, opacity: number): string {
  const cleanHex = hex.replace('#', '');

  // Specify lower alpha via simple math - 255 * 0.X to HEX - note for me bcs I'm stupid lol
  const alphaHex = Math.round(opacity * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${cleanHex}${alphaHex}`;
}

export const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
};

export function preventSubmitOnEnterKey(e: React.KeyboardEvent<HTMLFormElement>){
  if (e.key === 'Enter') {
    e.preventDefault();
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id?: string | null): boolean {
  if (!id) return false;
  return UUID_REGEX.test(id);
}