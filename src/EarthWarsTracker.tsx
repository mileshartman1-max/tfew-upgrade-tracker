
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { auth, db } from './firebase';
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { toast } from 'sonner';

export default function EarthWarsTracker() {
  const [user, setUser] = useState(null);
  const [upgrades, setUpgrades] = useState([]);
  const [buildingData, setBuildingData] = useState({});
  const [userProgress, setUserProgress] = useState({});
  const [tab, setTab] = useState('progress');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(u => {
      if (u) {
        setUser(u);
        loadUserProgress(u.uid);
      } else {
        setUser(null);
        setUserProgress({});
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadBuildings = async () => {
      const snap = await getDocs(collection(db, 'buildings'));
      const data = {};
      snap.forEach(doc => data[doc.id] = doc.data());
      setBuildingData(data);
    };
    loadBuildings();
  }, []);

  const loadUserProgress = uid => {
    onSnapshot(doc(db, 'user_progress', uid), snapshot => {
      if (snapshot.exists()) {
        setUserProgress(snapshot.data().buildings || {});
      } else {
        setUserProgress({});
      }
    });
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleLevelChange = async (building, level) => {
    const uid = user.uid;
    const newProgress = { ...userProgress, [building]: parseInt(level) };
    await setDoc(doc(db, 'user_progress', uid), { buildings: newProgress });
    toast(`Updated ${building} to level ${level}`);
  };

  const ProgressTab = () => (
    <div className="grid gap-4">
      {Object.keys(buildingData).map(key => {
        const b = buildingData[key];
        const currentLevel = userProgress[key] || 0;
        const pct = (currentLevel / b.maxLevel) * 100;
        return (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-4">
              <img src={`/images/buildings/${key}_lvl${currentLevel}.png`} alt={b.name} className="w-16 h-16" />
              <div className="w-full">
                <h3 className="text-lg font-semibold">{b.name} (Lv {currentLevel} / {b.maxLevel})</h3>
                <Progress value={pct} className="h-3" />
                <Input
                  type="number"
                  min={1}
                  max={b.maxLevel}
                  value={currentLevel}
                  onChange={e => handleLevelChange(key, e.target.value)}
                  className="mt-2 w-24"
                />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );

  const CalculatorTab = () => {
    const [selected, setSelected] = useState('');
    const [from, setFrom] = useState(1);
    const [to, setTo] = useState(2);

    const calc = () => {
      const data = buildingData[selected];
      if (!data || from >= to) return { time: 0, alloy: 0, energon: 0 };
      let time = 0, alloy = 0, energon = 0;
      for (let i = from; i < to; i++) {
        const lvl = data.levels[i];
        if (lvl) {
          time += parseTime(lvl.time);
          alloy += lvl.alloy;
          energon += lvl.energon;
        }
      }
      return { time, alloy, energon };
    };

    const parseTime = str => {
      const match = str.match(/(\d+)h/);
      return match ? parseInt(match[1]) : 0;
    };

    const { time, alloy, energon } = calc();

    return (
      <Card className="p-4 grid gap-4">
        <select value={selected} onChange={e => setSelected(e.target.value)}>
          <option value="">Select Building</option>
          {Object.keys(buildingData).map(k => <option key={k} value={k}>{buildingData[k].name}</option>)}
        </select>
        <div className="flex gap-2">
          <Input value={from} onChange={e => setFrom(parseInt(e.target.value))} type="number" min={1} />
          <span className="self-center">→</span>
          <Input value={to} onChange={e => setTo(parseInt(e.target.value))} type="number" min={from+1} />
        </div>
        <div>
          <p>Total Time: {time} hours</p>
          <p>Total Alloy: {alloy}</p>
          <p>Total Energon: {energon}</p>
        </div>
      </Card>
    );
  };

  const AllianceTab = () => (
    <Card className="p-4">
      <p>Coming soon: Shareable read-only dashboards for your alliance!</p>
    </Card>
  );

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-bold">TFEW Tracker</h1>
        {user ? (
          <Button onClick={handleLogout}>Logout</Button>
        ) : (
          <Button onClick={handleLogin}>Login with Google</Button>
        )}
      </div>
      {user && (
        <Tabs value={tab} onValueChange={setTab} className="grid gap-4">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="progress">Progress</TabsTrigger>
            <TabsTrigger value="calculator">Calculator</TabsTrigger>
            <TabsTrigger value="alliance">Alliance</TabsTrigger>
          </TabsList>
          <TabsContent value="progress"><ProgressTab /></TabsContent>
          <TabsContent value="calculator"><CalculatorTab /></TabsContent>
          <TabsContent value="alliance"><AllianceTab /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}
