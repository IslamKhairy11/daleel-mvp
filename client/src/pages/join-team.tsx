import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Users, CheckCircle, XCircle } from "lucide-react";

export default function JoinTeam() {
  const [, params] = useRoute("/join/:token");
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const token = params?.token;

  const { data: invite, isLoading, error } = useQuery<any>({
    queryKey: ["/api/team/join", token],
    queryFn: async () => {
      const res = await fetch(`/api/team/join/${token}`);
      if (!res.ok) throw new Error((await res.json()).detail || "Invalid invitation");
      return res.json();
    },
    enabled: !!token,
    retry: false,
  });

  const acceptMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/team/join/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        let detail = "Failed to join team";
        try {
          const errData = await res.json();
          detail = errData.detail || detail;
        } catch {}
        throw new Error(detail);
      }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.access_token) {
        localStorage.setItem("daleel_token", data.access_token);
      }
      setLocation("/employer/dashboard");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (error || !invite) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-0 shadow-lg">
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Invalid Invitation</h2>
            <p className="text-slate-500 mb-6">This invitation link is invalid or has expired.</p>
            <Button onClick={() => setLocation("/login")} variant="outline">Go to Login</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-0 shadow-lg">
        <CardHeader className="text-center pb-2">
          <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-xl">Join {invite.organization_name}</CardTitle>
          <p className="text-sm text-slate-500 mt-1">
            You've been invited as a <span className="font-medium text-teal-600 capitalize">{invite.role?.replace(/_/g, " ")}</span>
          </p>
        </CardHeader>
        <CardContent>
          {acceptMutation.isSuccess ? (
            <div className="text-center py-6">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <p className="text-lg font-medium text-slate-900">Welcome to the team!</p>
              <p className="text-sm text-slate-500">Redirecting to dashboard...</p>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); acceptMutation.mutate(); }} className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-4">
                <div className="text-sm space-y-1">
                  <p><span className="text-slate-400">Name:</span> <span className="font-medium text-slate-700">{invite.name}</span></p>
                  <p><span className="text-slate-400">Email:</span> <span className="font-medium text-slate-700">{invite.email}</span></p>
                  <p><span className="text-slate-400">Role:</span> <span className="font-medium text-teal-600 capitalize">{invite.role?.replace(/_/g, " ")}</span></p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="join-pw">Create a Password</Label>
                <Input
                  id="join-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Min. 6 characters"
                  className="rounded-lg"
                />
              </div>

              {acceptMutation.isError && (
                <p className="text-sm text-red-500">{(acceptMutation.error as Error).message}</p>
              )}

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 rounded-lg"
                disabled={acceptMutation.isPending || password.length < 6}
              >
                {acceptMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Joining...</>
                ) : (
                  "Accept & Join Team"
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
