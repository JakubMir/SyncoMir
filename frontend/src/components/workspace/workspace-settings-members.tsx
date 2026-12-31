import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {EllipsisVertical, Loader2, Search, X} from "lucide-react";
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
import {toast} from "sonner";
import type {Workspace} from "@/types";
import {useAddMembers, useChangeOwner, useRemoveMembers, useWorkspaceMembers} from "@/hooks/use-workspaces.ts";
import type {WorkspaceMemberResponse} from "@/types/api/workspace/WorkspaceMemberResponse.ts";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "../ui/dropdown-menu";
import {useTranslation} from "react-i18next";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function WorkspaceSettingsMembers({workspace, isOwner}: {workspace: Workspace, isOwner: boolean}){
    const {t} = useTranslation();
    const { data: members = [], isLoading: isLoadingMembers } = useWorkspaceMembers(workspace.id);

    const [emailsToInvite, setEmailsToInvite] = useState<string[]>([]);
    const [memberToRemove, setMemberToRemove] = useState<WorkspaceMemberResponse | null>(null);
    const [memberToMakeOwner, setMemberToMakeOwner] = useState<WorkspaceMemberResponse | null>(null);
    const [inputValue, setInputValue] = useState("");
    const [emailError, setEmailError] = useState("");

    const [searchQuery, setSearchQuery] = useState("");

    // Sort a shallow copy with owner first (never mutate TanStack Query cache in place)
    const sortedMembers = [...members].sort((a, b) => {
        if (a.id === workspace?.ownerId) return -1;
        if (b.id === workspace?.ownerId) return 1;
        return 0;
    });

    const addMembersMutation = useAddMembers(workspace.id!);
    const removeMembersMutation = useRemoveMembers(workspace.id!);
    const changeOwnerMutation = useChangeOwner(workspace.id!);

    const normalizedSearch = searchQuery.toLowerCase();
    const filteredMembers = sortedMembers.filter(item =>
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.email.toLowerCase().includes(normalizedSearch)
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
        }

        if (['Enter', ',', ' '].includes(e.key)) {
            e.preventDefault();
            const newEmail = inputValue.trim();

            if (newEmail) {
                if (!EMAIL_REGEX.test(newEmail)) {
                    setEmailError(t("workspace.invalidEmail"));
                    return;
                }

                if (emailsToInvite.includes(newEmail)) {
                    setEmailError(t("workspace.duplicateEmail"));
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
            if (!EMAIL_REGEX.test(pendingEmail)) {
                setEmailError(t("workspace.fixInvalidEmail"));
                return;
            }
            if (!finalEmails.includes(pendingEmail)) {
                finalEmails.push(pendingEmail);
            }
        }

        if (finalEmails.length === 0) return;

        try {
            await addMembersMutation.mutateAsync(finalEmails);
            setEmailsToInvite([]);
            setInputValue("");
            setEmailError("");
            toast.success(t("workspace.invitationSent"));
        } catch {
            toast.error(t("workspace.inviteFailed"));
        }
    };

    const isMemberMutationPending =
        addMembersMutation.isPending || removeMembersMutation.isPending || changeOwnerMutation.isPending;

    const handleRemoveMember = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (!memberToRemove || isMemberMutationPending) return;
        try {
            await removeMembersMutation.mutateAsync([memberToRemove.email]);
            setMemberToRemove(null);
        } catch {
            toast.error(t("workspace.removeMemberFailed"));
        }
    };

    const handleChangeOwner = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (!memberToMakeOwner || isMemberMutationPending) return;
        try {
            await changeOwnerMutation.mutateAsync(memberToMakeOwner.id);
            setMemberToMakeOwner(null);
            toast.success(t("workspace.ownershipTransferred"));
        } catch {
            toast.error(t("workspace.transferFailed"));
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("workspace.membersTitle")}</CardTitle>
                <CardDescription>{t("workspace.membersDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoadingMembers ? (
                        <div className="flex justify-center items-center min-h-[60vh]">
                            <Loader2 className="w-10 h-10 animate-spin text-muted-foreground" />
                        </div>
                ) : (
                    <>
                        {isOwner && (
                            <form onSubmit={handleInviteSubmit} noValidate className="flex flex-col gap-3 w-full mb-5">
                                <div className="flex gap-2 w-full flex-col sm:flex-row">
                                    <div className="flex-1 space-y-1">
                                        <Input
                                            type="email"
                                            aria-label={t("workspace.inviteEmailAria")}
                                            spellCheck={false}
                                            placeholder={t("workspace.invitePlaceholder")}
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
                                        className="primary-btn-text h-9 px-8 mt-2 sm:mt-0"
                                    >
                                        {addMembersMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                        {t("workspace.inviteButton")}
                                    </Button>
                                </div>

                                {emailsToInvite.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {emailsToInvite.map(email => (
                                            <Badge key={email} variant="secondary" className="px-2.5 py-1 text-xs flex items-center gap-1.5 font-medium max-w-xs">
                                                            <span className="truncate flex-1" title={email}>
                                                                {email}
                                                            </span>
                                                <button
                                                    type="button"
                                                    aria-label={t("workspace.removeEmailAria", {email})}
                                                    onClick={() => removeEmailToInvite(email)}
                                                    className="text-muted-foreground hover:text-destructive rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5 cursor-pointer" aria-hidden="true" />
                                                </button>
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </form>
                        )}

                        <div className="relative mb-5">
                            <Search aria-hidden="true" className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground/70"/>
                            <Input
                                type="search"
                                aria-label={t("workspace.searchMembersAria")}
                                placeholder={t("workspace.searchMembersPlaceholder")}
                                onInput={(e)=>setSearchQuery(e.currentTarget.value)}
                                className="h-8 rounded-md bg-muted/40 pl-8 py-4 text-sm shadow-none focus-visible:ring-1 border-input hover:bg-muted/60 transition-colors"
                            />
                        </div>

                        <div className="space-y-3">
                            {filteredMembers.length === 0 ? (
                                    <p className="text-sm font-medium pl-1 text-muted-foreground">
                                        {t("workspace.noUsersFound")}
                                    </p>
                            ) : (
                                filteredMembers.map((member: WorkspaceMemberResponse) => {
                                    const isMemberOwner = workspace.ownerId === member.id;
                                    return <div key={member.id} className="flex items-center justify-between gap-3 p-3 border rounded-md min-w-0">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium text-sm truncate">{member.name}</p>
                                            <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "px-2 py-0.5 text-[0.6875rem] rounded-md font-semibold uppercase tracking-wider select-none",
                                                    isMemberOwner
                                                        ? "bg-primary/15 text-primary border-primary/30"
                                                        : "bg-muted/60 text-muted-foreground border-border/60"
                                                )}
                                            >
                                                {isMemberOwner ? t("workspace.roleOwner") : t("workspace.roleMember")}
                                            </Badge>
                                            {isOwner && !isMemberOwner && (<DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        disabled={isMemberMutationPending}
                                                        aria-label={t("workspace.memberOptionsAria", {name: member.name})}
                                                        className="flex items-center justify-center size-7 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg disabled:opacity-50 disabled:pointer-events-none">
                                                        <EllipsisVertical className="size-4" aria-hidden="true"/>
                                                    </DropdownMenuTrigger>

                                                    <DropdownMenuContent align="end" className="w-auto">
                                                        <DropdownMenuItem
                                                            disabled={isMemberMutationPending}
                                                            onClick={() => setMemberToMakeOwner(member)}
                                                        >
                                                            {t("workspace.setAsOwner")}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                                            disabled={isMemberMutationPending}
                                                            onClick={() => setMemberToRemove(member)}
                                                        >
                                                            {t("workspace.removeMember")}
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>)}
                                        </div>
                                    </div>
                                })
                            )}
                        </div>

                        {/* REMOVE MEMBER DIALOG */}
                        <AlertDialog
                            open={!!memberToRemove}
                            onOpenChange={(isOpen) => {
                                if (removeMembersMutation.isPending) return;
                                if (!isOpen) setMemberToRemove(null);
                            }}
                        >
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>{t("workspace.removeMemberTitle")}</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {t("workspace.removeMemberDesc", {email: memberToRemove?.email})}
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel disabled={removeMembersMutation.isPending}>{t("common.cancel")}</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={handleRemoveMember}
                                        disabled={removeMembersMutation.isPending}
                                        variant='destructive'
                                    >
                                        {removeMembersMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                                        {t("common.remove")}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>

                        {/* SET NEW OWNER DIALOG */}
                        <AlertDialog
                            open={!!memberToMakeOwner}
                            onOpenChange={(isOpen) => {
                                if (changeOwnerMutation.isPending) return;
                                if (!isOpen) setMemberToMakeOwner(null);
                            }}
                        >
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>{t("workspace.transferTitle")}</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {t("workspace.transferDesc1", {name: memberToMakeOwner?.name})}
                                        <br/><br/>
                                        <strong>{t("workspace.transferWarningLabel")}</strong> {t("workspace.transferDesc2")}
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel disabled={changeOwnerMutation.isPending}>{t("common.cancel")}</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={handleChangeOwner}
                                        disabled={changeOwnerMutation.isPending}
                                        className="bg-primary primary-btn-text text-primary-foreground hover:bg-primary/90"
                                    >
                                        {changeOwnerMutation.isPending ? t("workspace.transferring") : t("workspace.transferButton")}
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