import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Loader2, Search, X} from "lucide-react";
import {Input} from "@/components/ui/input.tsx";
import {cn} from "@/lib/utils.ts";
import {Button} from "@/components/ui/button.tsx";
import {Badge} from "@/components/ui/badge.tsx";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog.tsx";
import React, {useState} from "react";
import type {Workspace} from "@/types";
import {useAddMembers, useRemoveMembers, useWorkspaceMembers} from "@/hooks/use-workspaces.ts";
import {useAuthStore} from "@/store/authStore.ts";
import type {WorkspaceMemberResponse} from "@/types/api/workspace/WorkspaceMemberResponse.ts";

function WorkspaceSettingsMembers({workspace, isOwner}: {workspace: Workspace, isOwner: boolean}){
    const currentUser = useAuthStore((state) => state.user);

    const { data: members = [], isLoading: isLoadingMembers } = useWorkspaceMembers(workspace.id);

    const [emailsToInvite, setEmailsToInvite] = useState<string[]>([]);
    const [memberToRemove, setMemberToRemove] = useState<string | null>(null);
    const [inputValue, setInputValue] = useState("");
    const [emailError, setEmailError] = useState("");

    const [searchQuery, setSearchQuery] = useState("");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Add owner to top
    members.sort((a, b) => {
        if (a.id === currentUser?.id) return -1;
        if (b.id === currentUser?.id) return 1;
        return 0;
    })

    const addMembersMutation = useAddMembers(workspace.id!);
    const removeMembersMutation = useRemoveMembers(workspace.id!);

    const filteredMembers = members.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
        }

        if (['Enter', ',', ' '].includes(e.key)) {
            e.preventDefault();
            const newEmail = inputValue.trim();

            if (newEmail) {
                if (!emailRegex.test(newEmail)) {
                    setEmailError("Please enter a valid email address.");
                    return;
                }

                if (emailsToInvite.includes(newEmail)) {
                    setEmailError("This email is already in the list.");
                    return;
                }


                setEmailsToInvite([...emailsToInvite, newEmail]);
                setInputValue("");
                setEmailError("");
            }
        } else if (e.key === 'Backspace' && inputValue === '' && emailsToInvite.length > 0) {
            setEmailsToInvite(emailsToInvite.slice(0, -1));
            setEmailError("");
        }
    };

    const removeEmailToInvite = (emailToRemove: string) => {
        setEmailsToInvite(emailsToInvite.filter(email => email !== emailToRemove));
    };

    const handleInviteSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();

        const finalEmails = [...emailsToInvite];
        const pendingEmail = inputValue.trim();

        // If user forgot to press Enter and clicked Invite
        if (pendingEmail && !finalEmails.includes(pendingEmail)) {
            if (!emailRegex.test(pendingEmail)) {
                setEmailError("Please fix the invalid email before inviting.");
                return;
            }
            if (!finalEmails.includes(pendingEmail)) {
                finalEmails.push(pendingEmail);
            }
        }

        if (finalEmails.length === 0) return;

        await addMembersMutation.mutateAsync(finalEmails);

        setEmailsToInvite([]);
        setInputValue("");
        setEmailError("");
    };

    const handleRemoveMember = async () => {
        if (!memberToRemove) return;
        await removeMembersMutation.mutateAsync([memberToRemove]);
        setMemberToRemove(null);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Workspace Members</CardTitle>
                <CardDescription>Invite new members and manage their roles.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoadingMembers ? (
                        <div className="flex justify-center items-center min-h-[60vh]">
                            <Loader2 className="w-10 h-10 animate-spin text-muted-foreground" />
                        </div>
                ) : (
                    <>
                        {isOwner && (
                            <form onSubmit={handleInviteSubmit} className="flex flex-col gap-3 w-full mb-5">
                                <div className="flex gap-2 w-full">
                                    <div className="flex-1 space-y-1">
                                        <Input
                                            type="text"
                                            placeholder="colleague@example.com (Press Enter or Space)"
                                            value={inputValue}
                                            onChange={(e) => {
                                                setInputValue(e.target.value);
                                                if (emailError) setEmailError("");
                                            }}
                                            onKeyDown={handleKeyDown}
                                            disabled={addMembersMutation.isPending}
                                            className={cn("w-full transition-colors", emailError && "border-destructive focus-visible:ring-destructive")}
                                        />
                                        {emailError && (
                                            <p className="text-sm text-destructive mt-3 font-normal">{emailError}</p>
                                        )}
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={addMembersMutation.isPending || (emailsToInvite.length === 0 && !inputValue.trim())}
                                        className="primary-btn-text h-9 px-8"
                                    >
                                        {addMembersMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                        Invite
                                    </Button>
                                </div>

                                {emailsToInvite.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {emailsToInvite.map(email => (
                                            <Badge key={email} variant="secondary" className="p-3 text-sm flex items-center gap-2 font-medium shadow-sm max-w-xs">
                                                            <span className="truncate flex-1" title={email}>
                                                                {email}
                                                            </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeEmailToInvite(email)}
                                                    className="text-muted-foreground hover:text-destructive rounded-full focus:outline-none transition-colors"
                                                >
                                                    <X className="w-4 h-4 cursor-pointer" />
                                                </button>
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </form>
                        )}

                        <div className="relative mb-5">
                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground/70"/>
                            <Input
                                type="search"
                                placeholder="Search member..."
                                onInput={(e)=>setSearchQuery(e.currentTarget.value)}
                                className="h-8 rounded-md bg-muted/40 pl-8 py-4 text-sm shadow-none focus-visible:ring-1 border-input hover:bg-muted/60 transition-colors"
                            />
                        </div>

                        <div className="space-y-3">
                            {filteredMembers.length === 0 ? (
                                    <p className="text-sm font-medium pl-1 text-muted-foreground">
                                        No users found
                                    </p>
                            ) : (
                                filteredMembers.map((member: WorkspaceMemberResponse) => {
                                    return <div key={member.id} className="flex items-center justify-between p-3 border rounded-md">
                                        <div>
                                            <p className="font-medium text-sm">{member.name}</p>
                                            <p className="text-xs text-muted-foreground">{member.email}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                                <span className={cn("text-xs px-2 py-1 rounded-md font-medium uppercase tracking-wider", workspace.ownerId === member.id ? "primary-btn-text bg-primary": "bg-muted")}>
                                                {workspace.ownerId === member.id ? "Owner" : "Member"}
                                            </span>
                                            {isOwner && workspace.ownerId !== member.id && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 cursor-pointer text-muted-foreground hover:text-destructive"
                                                    disabled={removeMembersMutation.isPending}
                                                    onClick={() => setMemberToRemove(member.email)}
                                                    title="Remove member"
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                })
                            )}
                        </div>

                        <AlertDialog open={!!memberToRemove} onOpenChange={(isOpen) => !isOpen && setMemberToRemove(null)}>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Remove member?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Are you sure you want to remove <strong>{memberToRemove}</strong> from this workspace? They will immediately lose access.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={handleRemoveMember}
                                        variant='destructive'
                                    >
                                        Remove
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </>
                )}
            </CardContent>
        </Card>
    )
}

export default WorkspaceSettingsMembers;