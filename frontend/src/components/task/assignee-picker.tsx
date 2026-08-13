import {Loader2, UserPlus} from "lucide-react";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList} from "@/components/ui/command";
import {Avatar, AvatarFallback} from "@/components/ui/avatar";
import {Button} from "@/components/ui/button";
import {getInitials} from "@/lib/utils";
import {useWorkspaceMembers} from "@/hooks/use-workspaces.ts";

interface AssigneePickerProps {
    workspaceId: string;
    value: string | null;
    onChange: (memberId: string | null) => void;
    disabled?: boolean;
}

function AssigneePicker({workspaceId, value, disabled = false, onChange}: AssigneePickerProps) {
    const {data: members = [], isLoading} = useWorkspaceMembers(workspaceId);
    const selectedMember = members.find(m => m.id === value);

    return (<Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-2 text-xs"
                    disabled={disabled}
                >
                    {selectedMember ? (<>
                            <Avatar className="w-5 h-5">
                                <AvatarFallback className="avatar-initials-text">
                                    {getInitials(selectedMember.name)}
                                </AvatarFallback>
                            </Avatar>
                            {selectedMember.name.split(" ")[0]}
                        </>) : (<><UserPlus className="w-3.5 h-3.5"/> Assign</>)}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-55 p-0" align="start">
                <Command>
                    <CommandInput className="text-sm" placeholder="Search member..." />
                    <CommandList>
                        {isLoading && (<div className="flex justify-center items-center p-4">
                                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground"/>
                            </div>)}
                        {!isLoading &&
                            <CommandEmpty className="py-3 text-center text-xs text-muted-foreground">No member
                                found.</CommandEmpty>}
                        <CommandGroup>
                            {members.map((member: any) => (<CommandItem
                                    key={member.id}
                                    value={member.name}
                                    data-checked={value === member.id}
                                    onSelect={() => onChange(member.id === value ? null : member.id)}
                                    className="cursor-pointer"
                                >
                                    <Avatar className="w-5 h-5">
                                        <AvatarFallback
                                            className="avatar-initials-text">{getInitials(member.name)}</AvatarFallback>
                                    </Avatar>
                                    {member.name}
                                </CommandItem>))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>);
}

export default AssigneePicker;