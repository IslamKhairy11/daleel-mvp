import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { MoreHorizontal, Calendar, Mail, Phone, Star } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import DaleelyChatbot from "@/components/employer/DaleelyChatbot";

interface Candidate {
  id: string;
  name: string;
  title: string;
  avatar: string;
  matchScore: number;
  appliedDate: string;
}

interface Column {
  id: string;
  title: string;
  color: string;
  candidates: Candidate[];
}

export default function Pipeline() {
  const [selectedJob, setSelectedJob] = useState("all");

  const [columns, setColumns] = useState<Column[]>([
    {
      id: "applied",
      title: "Applied",
      color: "bg-gray-400",
      candidates: [
        { id: "c1", name: "Ahmed Al-Rashid", title: "MEP Engineer", avatar: "AR", matchScore: 94, appliedDate: "2 days ago" },
        { id: "c2", name: "Sara Mohammed", title: "BIM Specialist", avatar: "SM", matchScore: 89, appliedDate: "3 days ago" },
      ],
    },
    {
      id: "ai_screened",
      title: "AI Screened",
      color: "bg-blue-400",
      candidates: [
        { id: "c3", name: "Omar Hassan", title: "Electrical Engineer", avatar: "OH", matchScore: 85, appliedDate: "4 days ago" },
      ],
    },
    {
      id: "shortlisted",
      title: "Shortlisted",
      color: "bg-yellow-400",
      candidates: [
        { id: "c4", name: "Fatima Ali", title: "Junior Architect", avatar: "FA", matchScore: 82, appliedDate: "1 week ago" },
        { id: "c5", name: "Khalid Ibrahim", title: "Project Manager", avatar: "KI", matchScore: 91, appliedDate: "1 week ago" },
      ],
    },
    {
      id: "interviewing",
      title: "Interviewing",
      color: "bg-teal-400",
      candidates: [
        { id: "c6", name: "Layla Ahmad", title: "HVAC Designer", avatar: "LA", matchScore: 88, appliedDate: "2 weeks ago" },
      ],
    },
    {
      id: "offer",
      title: "Offer",
      color: "bg-purple-400",
      candidates: [
        { id: "c7", name: "Youssef Nasser", title: "Senior Architect", avatar: "YN", matchScore: 96, appliedDate: "3 weeks ago" },
      ],
    },
    {
      id: "hired",
      title: "Hired",
      color: "bg-green-500",
      candidates: [],
    },
  ]);

  const jobs = [
    { id: "1", title: "Senior MEP Engineer" },
    { id: "2", title: "BIM Coordinator" },
    { id: "3", title: "Junior Architect" },
  ];

  const onDragEnd = (result: DropResult) => {
    const { source, destination } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const newColumns = [...columns];
    const sourceCol = newColumns.find(c => c.id === source.droppableId);
    const destCol = newColumns.find(c => c.id === destination.droppableId);

    if (!sourceCol || !destCol) return;

    const [movedCandidate] = sourceCol.candidates.splice(source.index, 1);
    destCol.candidates.splice(destination.index, 0, movedCandidate);

    setColumns(newColumns);
  };

  const getTotalCandidates = () => columns.reduce((sum, col) => sum + col.candidates.length, 0);

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8 h-full flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-pipeline-title">
              Applicants Pipeline
            </h1>
            <p className="text-gray-500 mt-1">
              {getTotalCandidates()} candidates across {columns.length} stages
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={selectedJob} onValueChange={setSelectedJob}>
              <SelectTrigger className="w-56" data-testid="select-job-filter">
                <SelectValue placeholder="All positions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Positions</SelectItem>
                {jobs.map(job => (
                  <SelectItem key={job.id} value={job.id}>{job.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex-1 overflow-x-auto">
            <div className="flex gap-4 h-full min-w-max pb-4">
              {columns.map((column) => (
                <div key={column.id} className="w-72 flex flex-col bg-gray-50 rounded-xl" data-testid={`column-${column.id}`}>
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${column.color}`} />
                        <h3 className="font-semibold text-gray-700">{column.title}</h3>
                      </div>
                      <Badge variant="secondary" className="bg-white">
                        {column.candidates.length}
                      </Badge>
                    </div>
                  </div>

                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`flex-1 p-2 space-y-2 overflow-y-auto min-h-[200px] ${
                          snapshot.isDraggingOver ? "bg-teal-50" : ""
                        }`}
                      >
                        {column.candidates.map((candidate, index) => (
                          <Draggable key={candidate.id} draggableId={candidate.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`bg-white rounded-lg shadow-sm border border-gray-100 p-3 ${
                                  snapshot.isDragging ? "shadow-lg ring-2 ring-teal-200" : ""
                                }`}
                                data-testid={`candidate-card-${candidate.id}`}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                      <AvatarFallback className="bg-teal-100 text-teal-700 text-xs">
                                        {candidate.avatar}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-sm font-medium text-gray-900">{candidate.name}</p>
                                      <p className="text-xs text-gray-500">{candidate.title}</p>
                                    </div>
                                  </div>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-6 w-6">
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem>
                                        <Mail className="h-4 w-4 mr-2" />
                                        Send Email
                                      </DropdownMenuItem>
                                      <DropdownMenuItem>
                                        <Calendar className="h-4 w-4 mr-2" />
                                        Schedule Interview
                                      </DropdownMenuItem>
                                      <DropdownMenuItem>
                                        <Phone className="h-4 w-4 mr-2" />
                                        Call Candidate
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-gray-400">{candidate.appliedDate}</span>
                                  <div className="flex items-center gap-1 text-teal-600">
                                    <Star className="h-3 w-3 fill-current" />
                                    <span className="font-medium">{candidate.matchScore}%</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </div>
        </DragDropContext>
      </div>
      <DaleelyChatbot currentPage="Pipeline" />
    </EmployerLayout>
  );
}
