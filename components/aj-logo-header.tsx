import React from 'react';
import { AJLogo } from './logos/aj-logo';

export const AJLogoHeader = () => (
  <div className="flex items-center gap-2 my-1.5">
    <AJLogo className="size-6.5" width={26} height={26} />
    <h2 className="text-xl font-normal font-be-vietnam-pro text-foreground dark:text-foreground">Melllo</h2>
  </div>
);
