"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Edit2, Trash2, ShieldCheck, User, Lock, Crown } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

interface UserDetailProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    banned: boolean;
    createdAt: Date;
    emailVerified: boolean;
    image: string | null;
    adminGrantedPro?: boolean;
  };
  currentUserId: string;
  userAccountInfo?: any;
  userStatsSlot?: React.ReactNode;
  view: "admin" | "public";
}

export function UserDetail({ user, currentUserId, userStatsSlot, view }: UserDetailProps) {
  const getUserAvatar = () => {
    return user.image || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`;
  };

  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user.name);
  const [editedEmail, setEditedEmail] = useState(user.email);
  const [adminGrantedPro, setAdminGrantedPro] = useState(user.adminGrantedPro || false);
  const [isTogglingPro, setIsTogglingPro] = useState(false);

  const handleToggleProStatus = async (enabled: boolean) => {
    setIsTogglingPro(true);
    try {
      const response = await fetch(`/api/admin/users/${user.id}/pro-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminGrantedPro: enabled }),
      });

      if (!response.ok) {
        throw new Error('Failed to update pro status');
      }

      const data = await response.json();
      setAdminGrantedPro(enabled);
      toast.success(data.message);
      
      // Refresh the page to update all data
      window.location.reload();
    } catch (error) {
      console.error('Error toggling pro status:', error);
      toast.error('Failed to update pro status');
    } finally {
      setIsTogglingPro(false);
    }
  };

  return (
    <div className="w-full flex-1">
      <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/users">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Users
            </Button>
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{user.name}</h1>
          <p className="text-muted-foreground">Manage user information, permissions, and account settings</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          {/* User Details Card */}
          <Card className="w-full">
            <CardHeader className="px-4 sm:px-6">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5" />
                <CardTitle>User Details</CardTitle>
              </div>
              <CardDescription>Update user information and view account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-4 sm:space-y-6 sm:px-6">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={getUserAvatar()} />
                    <AvatarFallback className="text-3xl">
                      {user.name.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <button className="absolute bottom-0 right-0 p-1.5 bg-background border rounded-full hover:bg-accent">
                    <Edit2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    className="h-11 text-base"
                    id="name"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    className="h-11 text-base"
                    id="email"
                    type="email"
                    value={editedEmail}
                    onChange={(e) => setEditedEmail(e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Joined</Label>
                    <Input className="h-11 text-base" value={format(new Date(user.createdAt), "MMMM do, yyyy")} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Updated</Label>
                    <Input className="h-11 text-base" value={format(new Date(user.createdAt), "MMMM do, yyyy")} disabled />
                  </div>
                </div>
              </div>

              <Button className="h-11 w-full text-base" disabled={!isEditing}>
                Save Changes
              </Button>
            </CardContent>
          </Card>

          {/* Access & Account Card */}
          <Card className="w-full">
            <CardHeader className="px-4 sm:px-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" />
                <CardTitle>Access & Account</CardTitle>
              </div>
              <CardDescription>Manage user permissions, account status, and security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-4 sm:space-y-6 sm:px-6">
              {/* Roles Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <Label className="text-sm font-semibold">Roles</Label>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-xs">
                    Edit Roles
                  </Button>
                </div>
                <div>
                  <Badge 
                    variant={user.role === "admin" ? "default" : "secondary"} 
                    className="px-3 py-1.5 text-sm capitalize"
                  >
                    {user.role}
                    <Edit2 className="h-3 w-3 ml-1" />
                  </Badge>
                </div>
              </div>

              <div className="border-t" />

              {/* Account Status Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-sm font-semibold">Account Status</Label>
                </div>
                <div>
                  <Badge 
                    variant={user.banned ? "destructive" : "outline"}
                    className={user.banned ? "px-3 py-1.5 text-sm" : "px-3 py-1.5 text-sm text-green-600 border-green-600"}
                  >
                    {user.banned ? "Banned" : "Active"}
                    <Edit2 className="h-3 w-3 ml-1" />
                  </Badge>
                </div>
              </div>

              <div className="border-t" />

              {/* Pro Subscription Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-sm font-semibold">Pro Subscription</Label>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium">Admin Grant Pro Access</p>
                    <p className="text-xs text-muted-foreground">
                      Manually grant or revoke pro subscription for this user
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Switch
                      checked={adminGrantedPro}
                      onCheckedChange={handleToggleProStatus}
                      disabled={isTogglingPro}
                    />
                    {adminGrantedPro && (
                      <Badge variant="default" className="text-xs">
                        <Crown className="h-3 w-3 mr-1" />
                        Pro
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t" />

              {/* Security Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-sm font-semibold">Security</Label>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-medium">Password Management</p>
                      <p className="text-xs text-muted-foreground">User has a password set</p>
                    </div>
                    <Button variant="outline" size="sm" className="h-8">
                      <Lock className="h-3 w-3 mr-1" />
                      Reset Password
                    </Button>
                  </div>
                </div>
              </div>

              <div className="border-t" />

              {/* Danger Zone */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-destructive" />
                  <Label className="text-sm font-semibold text-destructive">Danger Zone</Label>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium">Delete User</p>
                    <p className="text-xs text-muted-foreground mb-2">Permanently remove this user and all associated data</p>
                    <Button variant="destructive" className="h-11 w-full text-base">
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete User
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Statistics Section */}
        {userStatsSlot && (
          <Card className="w-full">
            <CardHeader className="px-4 sm:px-6">
              <CardTitle>Statistics</CardTitle>
              <CardDescription>User activity and usage statistics</CardDescription>
            </CardHeader>
            <CardContent className="px-4 sm:px-6">
              {userStatsSlot}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export function UserStatsCardLoaderSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-4 bg-muted rounded w-24 mb-2" />
      <div className="h-8 bg-muted rounded w-16" />
    </div>
  );
}
