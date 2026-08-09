"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Search, Moon, Sun, ExternalLink, Calendar, MapPin, Trophy, User, Sparkles, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

interface AutocompleteResult {
  name: string
  wscid: number
}

interface Competition {
  role: string
  points: number
  event: {
    name: string
    location: string
    date: string
    url?: string
  }
  result: string
}

interface DancerData {
  dominate_data: {
    type: string
    dancer: {
      id: number
      first_name: string
      last_name: string
      wscid: number
    }
    level: {
      required: string
      allowed: string
      reason: string
    }
    placements: {
      [dance: string]: {
        [level: string]: {
          division: {
            id: number
            name: string
            abbreviation: string
          }
          total_points: number
          wscid: number
          competitions: Competition[]
          adv_sliding: any[]
          as_sliding: any[]
        }
      }
    }
    recent_year: string
  }
  leader?: {
    type: string
    dancer: {
      id: number
      first_name: string
      last_name: string
      wscid: number
    }
    placements: any[]
    recent_year: number
  }
  follower?: {
    type: string
    dancer: {
      id: number
      first_name: string
      last_name: string
      wscid: number
    }
    level: {
      required: string
      allowed: string
      reason: string
    }
    placements: {
      [dance: string]: {
        [level: string]: {
          division: {
            id: number
            name: string
            abbreviation: string
          }
          total_points: number
          wscid: number
          competitions: Competition[]
          adv_sliding: any[]
          as_sliding: any[]
        }
      }
    }
    recent_year: string
  }
  non_dominate_lookup?: any[]
  non_dominate_data?: any
  dancer_first: string
  dancer_last: string
  dancer_wsdcid: number
  dominate_role: string
  non_dominate_role: string
  dominate_required: string
  dominate_allowed: string
  show_secondary_icons: number
  short_dominate_role: string
  short_non_dominate_role: string
  dominate_role_highest_level_points: number
  dominate_role_highest_level: string
  non_dominate_role_highest_level_points: string
  non_dominate_role_highest_level: string
  points_message: string
  recent_year: string
  is_pro: number
}

export default function WSCDRegistry() {
  const [searchTerm, setSearchTerm] = useState("")
  const [suggestions, setSuggestions] = useState<AutocompleteResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedDancer, setSelectedDancer] = useState<DancerData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [darkMode, setDarkMode] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})
  const searchRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [darkMode])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchSuggestions = async (query: string) => {
    if (query.length < 2) {
      setSuggestions([])
      return
    }

    try {
      const response = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      setSuggestions(data.slice(0, 8))
    } catch (err) {
      console.error("Error fetching suggestions:", err)
    }
  }

  const fetchDancerData = async (wscid: number) => {
    setLoading(true)
    setError("")

    try {
      // A GET, so the answer can be cached by the edge and by the browser.
      // As a POST every lookup travelled all the way to the registry, even for
      // a dancer somebody else had looked up seconds earlier.
      const response = await fetch(`/api/dancer?wscid=${encodeURIComponent(wscid)}`)

      if (!response.ok) {
        throw new Error("Failed to fetch dancer data")
      }

      const data = await response.json()
      setSelectedDancer(data)
      setShowSuggestions(false)
    } catch (err) {
      setError("Could not load that dancer's record. Please try again.")
      console.error("Error fetching dancer data:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    fetchSuggestions(value)
    setShowSuggestions(true)
  }

  const handleSuggestionClick = (suggestion: AutocompleteResult) => {
    setSearchTerm(suggestion.name)
    fetchDancerData(suggestion.wscid)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      console.log("[v0] Enter pressed, suggestions:", suggestions)
      if (suggestions.length > 0) {
        console.log("[v0] Selecting first suggestion:", suggestions[0])
        handleSuggestionClick(suggestions[0])
      }
    }
  }

  const toggleSection = (key: string) => {
    setExpandedSections((prev: Record<string, boolean>) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const getRoleBadgeColor = (role: string) => {
    return role.toLowerCase() === "leader"
      ? "bg-blue-500/30 text-blue-700 dark:text-blue-300 border-blue-500/50 dark:border-blue-400/50"
      : "bg-pink-500/30 text-pink-700 dark:text-pink-300 border-pink-500/50 dark:border-pink-400/50"
  }

  const getLevelBadgeColor = (level: string) => {
    const colors = {
      NOV: "bg-emerald-500/40 text-emerald-700 dark:text-emerald-300 border-emerald-500/60 dark:border-emerald-400/60",
      INT: "bg-amber-500/40 text-amber-700 dark:text-amber-300 border-amber-500/60 dark:border-amber-400/60",
      ADV: "bg-orange-500/40 text-orange-700 dark:text-orange-300 border-orange-500/60 dark:border-orange-400/60",
      ALL: "bg-red-500/40 text-red-700 dark:text-red-300 border-red-500/60 dark:border-red-400/60",
    }
    return colors[level as keyof typeof colors] || "bg-gray-500/40 text-gray-700 dark:text-gray-300 border-gray-500/60 dark:border-gray-400/60"
  }

  return (
    // No background here — body carries it, so the dancers behind can show through.
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 bg-primary/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute top-40 right-20 w-24 h-24 bg-secondary/10 rounded-full blur-2xl animate-bounce-subtle"></div>
        <div className="absolute bottom-20 left-1/4 w-40 h-40 bg-primary/5 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-40 right-1/3 w-28 h-28 bg-secondary/8 rounded-full blur-2xl animate-float"></div>
      </div>

      <header className="bg-card/80 backdrop-blur-2xl border border-border/60 sticky top-0 z-50 shadow-custom">
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 sm:space-x-6">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center animate-glow relative shadow-lg">
                <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-background" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl animate-pulse-slow"></div>
              </div>
              <div className="flex flex-col justify-center" style={{height: '3rem'}}>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold gradient-text leading-tight">WSDC Registry</h1>
                <p className="text-sm sm:text-base lg:text-lg text-muted-foreground font-semibold leading-tight">World Swing Dance Council Points Lookup</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDarkMode(!darkMode)}
              className="rounded-full bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl hover:bg-white/10 transition-all duration-300 hover:scale-110"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 lg:px-8 py-12 relative z-10">
        <div className="max-w-4xl mx-auto mb-16">
          <div className="text-center mb-12">
            <div className="inline-flex items-center space-x-4 mb-10">
              <Sparkles className="w-7 h-7 text-primary animate-pulse" />
              <span className="text-base font-bold text-primary uppercase tracking-widest">Registry Search</span>
              <Sparkles className="w-7 h-7 text-secondary animate-pulse" />
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl xl:text-8xl font-black mb-6 sm:mb-8 lg:mb-10 text-balance leading-tight">
              Find Your <span className="gradient-text animate-pulse-slow">Dance Legacy</span>
            </h2>
            <p className="text-lg sm:text-xl lg:text-2xl text-muted-foreground text-pretty max-w-2xl sm:max-w-3xl mx-auto leading-relaxed font-medium px-4">
              Discover competition history, registry points, and celebrate the journey of swing dancers worldwide
            </p>
          </div>

          <div className="relative max-w-2xl mx-auto" ref={searchRef}>
            <div className="relative">
              <Search className="absolute left-4 sm:left-6 top-1/2 transform -translate-y-1/2 text-muted-foreground w-6 h-6 sm:w-7 sm:h-7" />
              <Input
                type="text"
                placeholder="Search for a dancer..."
                value={searchTerm}
                onChange={handleSearchChange}
                onKeyDown={handleKeyPress}
                className="pl-12 sm:pl-16 h-16 sm:h-20 text-lg sm:text-xl bg-card/80 backdrop-blur-2xl border-2 border-transparent focus:ring-2 focus:ring-primary/50 transition-all duration-300 text-foreground placeholder:text-muted-foreground/60 hover:border-primary/30 focus:border-primary/50 rounded-2xl shadow-custom"
              />
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                <div className="w-8 h-8 bg-gradient-to-r from-primary to-secondary rounded-full animate-pulse-slow"></div>
              </div>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <Card className="absolute top-full left-0 right-0 mt-4 z-50 bg-card/80 backdrop-blur-2xl border border-border/60 hover:scale-[1.02] transition-all duration-300 animate-in slide-in-from-top-2 shadow-custom">
                <CardContent className="p-0">
                  {suggestions.map((suggestion: AutocompleteResult, index: number) => (
                    <button
                      key={suggestion.wscid}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-6 py-5 hover:bg-gradient-to-r hover:from-primary/10 hover:to-secondary/10 transition-all duration-300 border-b border-border/20 last:border-b-0 flex items-center space-x-4 group"
                    >
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <span className="font-semibold text-lg">{suggestion.name}</span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {loading && (
          <div className="text-center py-20">
            <div className="relative inline-block mb-8">
              <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              <div
                className="absolute inset-0 w-16 h-16 border-4 border-secondary/20 border-b-secondary rounded-full animate-spin"
                style={{ animationDirection: "reverse", animationDuration: "1.5s" }}
              ></div>
            </div>
            <p className="text-2xl font-semibold gradient-text animate-pulse-slow">Loading dancer information...</p>
          </div>
        )}

        {error && (
          <Card className="max-w-md mx-auto bg-card/80 backdrop-blur-2xl border border-destructive/50 hover:scale-[1.02] transition-all duration-300 shadow-custom">
            <CardContent className="p-8 text-center">
              <p className="text-destructive text-lg font-medium">{error}</p>
            </CardContent>
          </Card>
        )}

        {selectedDancer && selectedDancer.dominate_data && (
          <div className="max-w-6xl mx-auto space-y-8">
            <Card className="bg-card/90 backdrop-blur-2xl border border-border/80 hover:scale-[1.02] transition-all duration-300 animate-in fade-in-50 relative overflow-hidden shadow-custom">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5"></div>
              <CardHeader className="pb-8 relative z-10">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
                  <div className="space-y-6">
                    <CardTitle className="text-5xl font-black text-balance gradient-text">
                      {selectedDancer.dominate_data.dancer.first_name} {selectedDancer.dominate_data.dancer.last_name}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-6 text-muted-foreground">
                      <span className="flex items-center space-x-3 text-lg">
                        <User className="w-5 h-5 text-primary" />
                        <span className="font-semibold">WSDC ID: {selectedDancer.dominate_data.dancer.wscid}</span>
                      </span>
                      <span className="text-primary">•</span>
                      <span className="flex items-center space-x-3 text-lg">
                        <Calendar className="w-5 h-5 text-secondary" />
                        <span className="font-semibold">Recent Year: {selectedDancer.dominate_data.recent_year}</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col space-y-4">
                    <Badge
                      className={`${getLevelBadgeColor(selectedDancer.dominate_data.level.required)} px-6 py-3 text-base font-bold border-2 shadow-lg`}
                    >
                      Required: {selectedDancer.dominate_data.level.required}
                    </Badge>
                    <Badge
                      className={`${getLevelBadgeColor(selectedDancer.dominate_data.level.allowed)} px-6 py-3 text-base font-bold border-2 shadow-lg`}
                    >
                      Allowed: {selectedDancer.dominate_data.level.allowed}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 lg:space-y-8">
                {Object.entries(selectedDancer.dominate_data.placements).map(([dance, levels]: [string, any]) => (
                  <div key={dance} className="space-y-8">
                    <div className="text-center">
                      <h3 className="text-2xl sm:text-3xl font-bold gradient-text mb-2">{dance}</h3>
                      <div className="w-16 sm:w-24 h-1 bg-gradient-to-r from-primary to-secondary mx-auto rounded-full"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6 xl:gap-8">
                      {Object.entries(levels).map(([level, data]: [string, any]) => (
                        <div key={level} className="group">
                          <div className="relative bg-card/70 backdrop-blur-xl border border-border/60 rounded-2xl p-4 sm:p-6 hover:scale-105 hover:shadow-2xl hover:shadow-primary/20 dark:hover:shadow-primary/30 hover:border-primary/50 dark:hover:border-primary/60 dark:hover:dark-mode-glow transition-all duration-300 overflow-hidden touch-show-overlay touch-press">
                            {/* Background gradient overlay */}
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover-overlay"></div>
                            {/* Glow effect for dark mode */}
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-secondary/20 opacity-0 group-hover:opacity-100 dark:group-hover:opacity-100 transition-opacity duration-300 rounded-2xl hover-overlay"></div>
                            
                            {/* Level badge with icon */}
                            <div className="relative z-10 flex flex-col items-center text-center space-y-3 sm:space-y-4">
                              <div className={`${getLevelBadgeColor(level)} px-4 py-2 sm:px-6 sm:py-3 rounded-xl font-bold text-sm sm:text-lg shadow-lg group-hover:scale-110 group-hover:shadow-xl group-hover:shadow-primary/30 dark:group-hover:shadow-primary/40 group-hover:brightness-110 transition-all duration-300 touch-glow`}>
                                {level}
                              </div>
                              
                              {/* Points display */}
                              <div className="space-y-1 sm:space-y-2">
                                <div className="text-2xl sm:text-3xl font-black gradient-text group-hover:drop-shadow-lg group-hover:drop-shadow-primary/50 dark:group-hover:drop-shadow-primary/60 transition-all duration-300">{data.total_points}</div>
                                <div className="text-xs sm:text-sm text-muted-foreground font-medium group-hover:text-foreground transition-colors duration-300">Total Points</div>
                              </div>
                              
                              {/* Competition count */}
                              <div className="flex items-center space-x-2 text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                                <Trophy className="w-3 h-3 sm:w-4 sm:h-4 group-hover:text-primary group-hover:drop-shadow-lg group-hover:drop-shadow-primary/50 dark:group-hover:drop-shadow-primary/60 transition-all duration-300" />
                                <span className="text-xs sm:text-sm font-medium">{data.competitions.length} competition{data.competitions.length !== 1 ? "s" : ""}</span>
                              </div>
                              
                              {/* View history button */}
                              <Collapsible
                                open={expandedSections[`${dance}-${level}`]}
                                onOpenChange={() => toggleSection(`${dance}-${level}`)}
                              >
                                <CollapsibleTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    className="w-full mt-3 sm:mt-4 p-2 sm:p-3 bg-card/40 backdrop-blur-xl border border-border/50 hover:bg-card/60 hover:border-primary/50 dark:hover:border-primary/60 hover:shadow-lg hover:shadow-primary/20 dark:hover:shadow-primary/30 group-hover:bg-primary/10 dark:group-hover:bg-primary/20 transition-all duration-300 rounded-xl text-xs font-medium text-muted-foreground/70 hover:text-foreground group-hover:text-primary touch-button"
                                  >
                                    <span>View Competition History</span>
                                    <ChevronDown className={`w-4 h-4 ml-2 transition-transform duration-300 ${expandedSections[`${dance}-${level}`] ? 'rotate-180' : ''}`} />
                                  </Button>
                                </CollapsibleTrigger>
                                <CollapsibleContent className="mt-3">
                                  <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent pr-2">
                                    {data.competitions
                                      .sort((a: Competition, b: Competition) => new Date(b.event.date).getTime() - new Date(a.event.date).getTime())
                                      .map((comp: Competition, index: number) => (
                                        <div
                                          key={index}
                                          className="bg-card/30 backdrop-blur-xl border border-border/40 rounded-lg p-4 hover:bg-card/50 hover:border-primary/20 dark:hover:border-primary/30 hover:shadow-sm transition-all duration-200"
                                        >
                                          <div className="space-y-3">
                                            {/* Event name and points */}
                                            <div className="flex items-start justify-between gap-3">
                                              <div className="flex-1 min-w-0">
                                                {comp.event.url ? (
                                                  <a
                                                    href={comp.event.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-semibold text-primary hover:text-primary/80 transition-colors flex items-center gap-2 group"
                                                  >
                                                    <span className="text-sm leading-relaxed break-words">{comp.event.name}</span>
                                                    <ExternalLink className="w-3 h-3 flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                                  </a>
                                                ) : (
                                                  <span className="font-semibold text-sm leading-relaxed break-words">{comp.event.name}</span>
                                                )}
                                              </div>
                                              <Badge className="bg-primary/20 text-primary border-primary/30 px-3 py-1 text-xs font-semibold flex-shrink-0">
                                                {comp.points} pts
                                              </Badge>
                                            </div>
                                            
                                            {/* Location and date */}
                                            <div className="space-y-2">
                                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <MapPin className="w-4 h-4 flex-shrink-0" />
                                                <span className="leading-relaxed break-words">{comp.event.location}</span>
                                              </div>
                                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Calendar className="w-4 h-4 flex-shrink-0" />
                                                <span className="leading-tight">{comp.event.date}</span>
                                              </div>
                                            </div>
                                            
                                            {/* Role and result */}
                                            <div className="flex items-center gap-3 pt-1">
                                              <Badge className={`${getRoleBadgeColor(comp.role)} px-3 py-1 text-xs font-medium`}>
                                                {comp.role}
                                              </Badge>
                                              <span className="text-sm font-semibold text-muted-foreground">Result: #{comp.result}</span>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {!selectedDancer && !loading && !error && (
          <div className="text-center py-20 max-w-lg mx-auto">
            <div className="relative inline-block mb-10">
              <div className="w-24 h-24 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-3xl flex items-center justify-center animate-float shadow-2xl dark:shadow-black/50">
                <Trophy className="w-12 h-12 text-primary" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-secondary rounded-full animate-bounce-subtle shadow-lg"></div>
              <div className="absolute -bottom-2 -left-2 w-6 h-6 bg-primary rounded-full animate-pulse-slow shadow-lg"></div>
            </div>
            <h3 className="text-4xl font-bold mb-6 gradient-text">Ready to Explore</h3>
            <p className="text-muted-foreground text-xl text-pretty leading-relaxed font-medium">
              Enter a dancer's name above to discover their competition journey and celebrate their achievements
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
