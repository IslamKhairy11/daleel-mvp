import { Trophy, Award, Target, Zap, Clock, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function Challenges() {
  const activeChallenges = [
    {
      id: 1,
      title: "MEP Design Sprint",
      description: "Design a complete MEP system for a 10-story commercial building within 48 hours",
      difficulty: "Expert",
      points: 500,
      badge: "MEP Master",
      deadline: "3 days left",
      participants: 45,
      completion: 0,
    },
    {
      id: 2,
      title: "BIM Clash Resolution",
      description: "Identify and resolve 50 clashes in a complex BIM model",
      difficulty: "Advanced",
      points: 300,
      badge: "Clash Detective",
      deadline: "5 days left",
      participants: 78,
      completion: 0,
    },
    {
      id: 3,
      title: "Revit Family Creation",
      description: "Create 10 parametric Revit families for HVAC equipment",
      difficulty: "Intermediate",
      points: 200,
      badge: "Family Pro",
      deadline: "7 days left",
      participants: 123,
      completion: 0,
    },
  ];

  const completedChallenges = [
    {
      id: 4,
      title: "AutoCAD Speed Drafting",
      points: 150,
      badge: "Speed Drafter",
      rank: 12,
      participants: 95,
    },
    {
      id: 5,
      title: "Electrical Load Calculation",
      points: 250,
      badge: "Load Master",
      rank: 8,
      participants: 67,
    },
  ];

  const leaderboard = [
    { rank: 1, name: "Ahmed Hassan", points: 2450, badges: 12 },
    { rank: 2, name: "Sara Mohamed", points: 2280, badges: 11 },
    { rank: 3, name: "You", points: 1850, badges: 8 },
    { rank: 4, name: "Omar Ali", points: 1650, badges: 7 },
    { rank: 5, name: "Fatima Ibrahim", points: 1520, badges: 9 },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Challenges & Competitions</h1>
          <p className="text-gray-600">Prove your skills, earn badges, and climb the leaderboard</p>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-total-points">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Total Points</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">1,850</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-badges-earned">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Badges Earned</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">8</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-rank">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Global Rank</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">#3</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-completed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{completedChallenges.length}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-4">Active Challenges</h2>
            <div className="space-y-4">
              {activeChallenges.map((challenge) => (
                <Card key={challenge.id} className="hover:shadow-lg transition" data-testid={`card-challenge-${challenge.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-xl">{challenge.title}</CardTitle>
                          <Badge className="bg-purple-100 text-purple-700">{challenge.difficulty}</Badge>
                        </div>
                        <CardDescription>{challenge.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center text-sm text-gray-600">
                          <Trophy className="w-4 h-4 mr-2 text-purple-600" />
                          <span>{challenge.points} points</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Award className="w-4 h-4 mr-2 text-purple-600" />
                          <span>Badge: {challenge.badge}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="w-4 h-4 mr-2 text-purple-600" />
                          <span>{challenge.deadline}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Users className="w-4 h-4 mr-2 text-purple-600" />
                          <span>{challenge.participants} participants</span>
                        </div>
                      </div>
                      <Button className="w-full bg-purple-600 hover:bg-purple-700" data-testid={`button-join-${challenge.id}`}>
                        <Zap className="w-4 h-4 mr-2" />
                        Join Challenge
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <h2 className="text-2xl font-bold mt-8 mb-4">Completed Challenges</h2>
            <div className="space-y-3">
              {completedChallenges.map((challenge) => (
                <Card key={challenge.id} data-testid={`card-completed-${challenge.id}`}>
                  <CardContent className="py-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold">{challenge.title}</h3>
                        <p className="text-sm text-gray-600">
                          Rank #{challenge.rank} out of {challenge.participants}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-1">
                          <Trophy className="w-4 h-4 text-yellow-600" />
                          <span className="font-semibold">{challenge.points} pts</span>
                        </div>
                        <Badge variant="secondary">{challenge.badge}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div>
            <Card data-testid="card-leaderboard">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-purple-600" />
                  Leaderboard
                </CardTitle>
                <CardDescription>Top performers this month</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {leaderboard.map((user) => (
                    <div 
                      key={user.rank} 
                      className={`flex items-center gap-3 p-3 rounded-lg ${
                        user.name === "You" ? "bg-purple-50 border border-purple-200" : "bg-gray-50"
                      }`}
                      data-testid={`leaderboard-rank-${user.rank}`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        user.rank === 1 ? "bg-yellow-400 text-white" :
                        user.rank === 2 ? "bg-gray-300 text-white" :
                        user.rank === 3 ? "bg-orange-400 text-white" :
                        "bg-gray-200 text-gray-700"
                      }`}>
                        {user.rank}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold">{user.name}</div>
                        <div className="text-xs text-gray-600">{user.badges} badges</div>
                      </div>
                      <div className="text-right font-semibold text-purple-600">
                        {user.points.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
