"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { MapPin, Users, TrendingUp, AlertTriangle, ArrowRight, Activity, GitBranch, Map, Image as ImageIcon } from "lucide-react";
import { GoogleMap, useJsApiLoader, Marker, HeatmapLayer } from "@react-google-maps/api";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

// Mock Data for the hackathon demo
const trendData = [
  { month: 'Jan', requests: 45 },
  { month: 'Feb', requests: 52 },
  { month: 'Mar', requests: 38 },
  { month: 'Apr', requests: 65 },
  { month: 'May', requests: 89 },
  { month: 'Jun', requests: 120 },
];

const mockProjects = [
  {
    id: 1,
    title: "Primary School Upgrade (Ward 4)",
    category: "Education",
    demandCount: 142,
    populationServed: 340,
    cost: "₹15 Lakhs",
    priorityScore: 88,
    rootCause: "Overcrowding & distance (6.2km to next school)",
  },
  {
    id: 2,
    title: "Vocational Training Centre (Ward 7)",
    category: "Livelihood",
    demandCount: 45,
    populationServed: 90,
    cost: "₹25 Lakhs",
    priorityScore: 54,
    rootCause: "Youth unemployment",
  }
];

export default function MPDashboard() {
  const [activeTab, setActiveTab] = useState<"priorities" | "map" | "simulator">("priorities");
  const [selectedScenario, setSelectedScenario] = useState<number | null>(null);
  const [rawSubmissions, setRawSubmissions] = useState<any[]>([]);

  useEffect(() => {
    let unsubscribe: () => void = () => {};

    const setupFirebaseListener = async () => {
      try {
        const { collection, onSnapshot, query, orderBy } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        
        const q = query(collection(db, "submissions"), orderBy("timestamp", "desc"));
        unsubscribe = onSnapshot(q, (snapshot) => {
          const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setRawSubmissions(docs);
        }, (error) => {
          console.warn("Firestore listener error, falling back to localStorage", error);
          loadFromLocal();
        });
      } catch (err) {
        console.warn("Could not setup Firestore, using localStorage", err);
        loadFromLocal();
      }
    };

    const loadFromLocal = () => {
      const saved = localStorage.getItem("cdip_submissions");
      if (saved) setRawSubmissions(JSON.parse(saved));
    };

    setupFirebaseListener();

    // Setup listener for storage changes (works across tabs as fallback)
    const handleStorage = () => loadFromLocal();
    window.addEventListener("storage", handleStorage);
    
    return () => {
      unsubscribe();
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-50">
      
      {/* Header */}
      <header className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-bold font-outfit text-white tracking-tight">MP Decision Dashboard</h1>
          <p className="text-slate-400">Constituency Demand Intelligence Platform (CDIP)</p>
        </div>
        <div className="flex gap-4">
          <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors">
            Export Brief (PDF)
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sidebar Nav */}
        <div className="lg:col-span-2 space-y-2">
          <button 
            onClick={() => setActiveTab("priorities")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "priorities" ? "bg-indigo-600 text-white" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <Activity className="w-5 h-5" />
            <span className="font-medium">Priorities</span>
          </button>
          <button 
            onClick={() => setActiveTab("simulator")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "simulator" ? "bg-indigo-600 text-white" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <GitBranch className="w-5 h-5" />
            <span className="font-medium">Simulator</span>
          </button>
          <button 
            onClick={() => setActiveTab("map")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "map" ? "bg-indigo-600 text-white" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <Map className="w-5 h-5" />
            <span className="font-medium">Hotspots</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-10">
          
          {activeTab === "priorities" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              
              {/* Stats Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                  <div className="text-slate-400 text-sm mb-2">Total Needs Logged</div>
                  <div className="text-3xl font-bold font-outfit">1,248</div>
                  <div className="text-emerald-400 text-xs mt-2 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> +12% this month</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                  <div className="text-slate-400 text-sm mb-2">Top Priority Sector</div>
                  <div className="text-xl font-bold font-outfit text-indigo-400">Education</div>
                  <div className="text-slate-500 text-xs mt-2">42% of total volume</div>
                </div>
              </div>

              {/* Priority List */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-xl font-bold font-outfit mb-6">AI Ranked Candidate Projects</h2>
                <div className="space-y-4">
                  {mockProjects.map((proj, idx) => (
                    <div key={proj.id} className="group flex flex-col md:flex-row items-center gap-6 p-4 rounded-xl border border-slate-800 hover:border-indigo-500/50 bg-slate-950/50 transition-colors">
                      <div className="flex-shrink-0 w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center font-bold text-2xl text-indigo-300">
                        #{idx + 1}
                      </div>
                      <div className="flex-grow">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-lg font-semibold">{proj.title}</h3>
                          <span className="px-2 py-1 bg-indigo-500/10 text-indigo-400 rounded-md text-xs">{proj.category}</span>
                        </div>
                        <p className="text-sm text-slate-400 mb-3">Root cause identified: {proj.rootCause}</p>
                        
                        <div className="flex gap-6 text-sm">
                          <div className="flex items-center gap-2 text-slate-300">
                            <Users className="w-4 h-4 text-slate-500" /> {proj.populationServed} served
                          </div>
                          <div className="flex items-center gap-2 text-slate-300">
                            <AlertTriangle className="w-4 h-4 text-amber-500" /> {proj.demandCount} citizen requests
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-3xl font-bold text-emerald-400">{proj.priorityScore}</div>
                        <div className="text-xs text-slate-500">Impact Score</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Raw Submissions List (For Demo) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold font-outfit">Live Citizen Submissions (Demo)</h2>
                  <span className="bg-slate-800 px-3 py-1 rounded-full text-xs text-slate-400">{rawSubmissions.length} new items</span>
                </div>
                
                {rawSubmissions.length === 0 ? (
                  <p className="text-slate-500 italic text-center py-8 border border-dashed border-slate-700 rounded-xl">
                    No new submissions found. Try submitting one from the citizen portal!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {rawSubmissions.map((sub, idx) => (
                      <div key={idx} className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl flex gap-4 items-start">
                        {sub.image ? (
                          <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-slate-800">
                            <img src={sub.image} alt="user upload" className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-lg bg-slate-800/50 flex flex-col items-center justify-center flex-shrink-0 text-slate-500">
                            <ImageIcon className="w-6 h-6 mb-1" />
                            <span className="text-[10px]">No Photo</span>
                          </div>
                        )}
                        <div className="flex-grow">
                          <p className="text-sm text-slate-300 line-clamp-2">{sub.description}</p>
                          <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                            <span>{new Date(sub.timestamp).toLocaleString()}</span>
                            {sub.location && (
                              <span className="flex items-center gap-1 text-emerald-500/80"><MapPin className="w-3 h-3" /> Geotagged</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "simulator" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/20 rounded-2xl p-8">
                <h2 className="text-2xl font-bold font-outfit mb-2">Counterfactual Impact Simulator</h2>
                <p className="text-slate-400 mb-8 max-w-2xl">Compare competing development plans side-by-side to understand the trade-offs in population coverage and root-cause resolution.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Option A */}
                  <div 
                    onClick={() => setSelectedScenario(1)}
                    className={`p-6 rounded-2xl border-2 cursor-pointer transition-all ${selectedScenario === 1 ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-700 bg-slate-900 hover:border-slate-600'}`}
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">Fund Primary School</h3>
                      <div className="px-3 py-1 bg-slate-800 rounded-full text-xs font-mono">₹15 Lakhs</div>
                    </div>
                    <ul className="space-y-3 text-sm text-slate-300 mb-6">
                      <li className="flex items-center gap-2"><ArrowRight className="w-4 h-4 text-emerald-500" /> Resolves 142 direct complaints</li>
                      <li className="flex items-center gap-2"><ArrowRight className="w-4 h-4 text-emerald-500" /> Serves 340 students (2x capacity)</li>
                      <li className="flex items-center gap-2"><ArrowRight className="w-4 h-4 text-emerald-500" /> Reduces avg travel distance by 4km</li>
                    </ul>
                    <div className="w-full bg-slate-800 rounded-full h-2 mb-1">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '88%' }}></div>
                    </div>
                    <div className="text-xs text-slate-500 text-right">88/100 Composite Score</div>
                  </div>

                  {/* Option B */}
                  <div 
                    onClick={() => setSelectedScenario(2)}
                    className={`p-6 rounded-2xl border-2 cursor-pointer transition-all ${selectedScenario === 2 ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-700 bg-slate-900 hover:border-slate-600'}`}
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">Fund Vocational Centre</h3>
                      <div className="px-3 py-1 bg-slate-800 rounded-full text-xs font-mono">₹25 Lakhs</div>
                    </div>
                    <ul className="space-y-3 text-sm text-slate-300 mb-6">
                      <li className="flex items-center gap-2"><ArrowRight className="w-4 h-4 text-emerald-500" /> Resolves 45 direct complaints</li>
                      <li className="flex items-center gap-2"><ArrowRight className="w-4 h-4 text-emerald-500" /> Serves 90 adults</li>
                      <li className="flex items-center gap-2 text-rose-400"><ArrowRight className="w-4 h-4 text-rose-500" /> Leaves 340 students unserved</li>
                    </ul>
                    <div className="w-full bg-slate-800 rounded-full h-2 mb-1">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '54%' }}></div>
                    </div>
                    <div className="text-xs text-slate-500 text-right">54/100 Composite Score</div>
                  </div>
                </div>
                
                {selectedScenario && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 p-4 bg-indigo-900/30 border border-indigo-500/30 rounded-xl">
                    <p className="text-indigo-200">
                      <strong>AI Recommendation:</strong> Scenario {selectedScenario === 1 ? 'A (Primary School)' : 'B (Vocational Centre)'} provides {selectedScenario === 1 ? 'a 62% higher impact per rupee spent, resolving a critical infrastructure gap identified by 142 distinct citizens.' : 'lower immediate impact according to current demographic constraints. Ensure this aligns with long-term macroeconomic planning.'}
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "map" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-[600px] bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center">
              <div className="text-slate-500 flex flex-col items-center">
                <MapPin className="w-12 h-12 mb-4 opacity-50" />
                <p>Google Maps Integration Active</p>
                <p className="text-sm">(Requires API Key in .env.local to render actual heatmap tiles)</p>
              </div>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}
