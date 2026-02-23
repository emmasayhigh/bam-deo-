import React, { useEffect, useRef, useState } from 'react';
import { Difficulty, Player, Zombie, Resource, Structure, Particle, Inventory, NPC } from './types';
import { Heart, Clock, Hammer, Syringe, Plus, Activity, Sword, Shield, Radio, Package, AlertTriangle } from 'lucide-react';
import { drawIsometricBox, drawIsometricCylinder } from './utils';

interface GameProps {
  difficulty: Difficulty;
  onGameOver: (time: number) => void;
}

export default function Game({ difficulty, onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [inv, setInv] = useState<Inventory>({ herb: 0, wood: 0, stone: 0, scrap: 0, vine: 0, radio: 0 });
  const [stats, setStats] = useState({ hp: 100, infection: 0, isInfected: false, hallucination: false, weapon: 'knife' as 'knife' | 'spear' | 'machete' });
  const [time, setTime] = useState(0);
  const [buildMode, setBuildMode] = useState<'wall' | 'spike_trap' | 'bear_trap' | null>(null);
  const [eventMessage, setEventMessage] = useState('');
  
  const keys = useRef<{ [key: string]: boolean }>({});
  const mousePos = useRef({ x: 0, y: 0 });
  
  const state = useRef({
    player: { id: 'p', x: 0, y: 0, radius: 20, hp: 100, maxHp: 100, speed: 250, infection: 0, isInfected: false, hallucination: false, hallucinationTimer: 0, weapon: 'knife', attackCooldown: 0 } as Player,
    zombies: [] as Zombie[],
    resources: [] as Resource[],
    structures: [] as Structure[],
    particles: [] as Particle[],
    npcs: [] as NPC[],
    lastTime: performance.now(),
    survivedTime: 0,
    camera: { x: 0, y: 0 },
    nextEventTime: 60,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      mousePos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Initial resources
    for(let i=0; i<100; i++) {
      const typeRand = Math.random();
      let type: Resource['type'] = 'wood';
      if (typeRand < 0.3) type = 'herb';
      else if (typeRand < 0.6) type = 'stone';
      else if (typeRand < 0.8) type = 'vine';
      else if (typeRand < 0.9) type = 'scrap';

      state.current.resources.push({
        id: Math.random().toString(),
        x: (Math.random() - 0.5) * 4000,
        y: (Math.random() - 0.5) * 4000,
        radius: 15,
        type
      });
    }

    let animationId: number;

    const loop = (t: number) => {
      const dt = (t - state.current.lastTime) / 1000;
      state.current.lastTime = t;
      update(dt);
      draw(ctx);
      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [difficulty]);

  const triggerEvent = () => {
    const s = state.current;
    const p = s.player;
    const angle = Math.random() * Math.PI * 2;
    const dist = 500;
    const ex = p.x + Math.cos(angle) * dist;
    const ey = p.y + Math.sin(angle) * dist;

    const eventType = Math.random();
    if (eventType < 0.4) {
      // Supply drop
      s.structures.push({ id: Math.random().toString(), x: ex, y: ey, radius: 30, type: 'supply_crate', hp: 50, maxHp: 50 });
      setEventMessage('Hòm tiếp tế đã rơi xuống gần đây!');
    } else if (eventType < 0.7) {
      // Friendly NPC
      s.npcs.push({ id: Math.random().toString(), x: ex, y: ey, radius: 20, hp: 100, maxHp: 100, state: 'follow', lastAttackTime: 0 });
      setEventMessage('Một người sống sót đang cần giúp đỡ!');
    } else if (eventType < 0.9) {
      // Hostile NPC (Bandit)
      s.npcs.push({ id: Math.random().toString(), x: ex, y: ey, radius: 20, hp: 100, maxHp: 100, state: 'attack', targetId: p.id, lastAttackTime: 0 });
      setEventMessage('Cẩn thận! Có kẻ cướp đang lảng vảng!');
    } else {
      // Radio part
      s.resources.push({ id: Math.random().toString(), x: ex, y: ey, radius: 15, type: 'scrap' }); // Placeholder for radio part
      setEventMessage('Phát hiện tín hiệu lạ...');
    }

    setTimeout(() => setEventMessage(''), 5000);
  };

  const update = (dt: number) => {
    const s = state.current;
    const p = s.player;

    s.survivedTime += dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;

    if (s.survivedTime > s.nextEventTime) {
      triggerEvent();
      s.nextEventTime += 60 + Math.random() * 60; // Next event in 1-2 mins
    }

    let moveX = 0;
    let moveY = 0;
    if (keys.current['w'] || keys.current['arrowup']) moveY -= 1;
    if (keys.current['s'] || keys.current['arrowdown']) moveY += 1;
    if (keys.current['a'] || keys.current['arrowleft']) moveX -= 1;
    if (keys.current['d'] || keys.current['arrowright']) moveX += 1;

    if (p.hallucination) {
      p.hallucinationTimer -= dt;
      if (p.hallucinationTimer <= 0) p.hallucination = false;
      if (Math.random() < 0.1) {
        moveX = (Math.random() - 0.5) * 2;
        moveY = (Math.random() - 0.5) * 2;
      }
    }

    const length = Math.sqrt(moveX * moveX + moveY * moveY);
    if (length > 0) {
      p.x += (moveX / length) * p.speed * dt;
      p.y += (moveY / length) * p.speed * dt;
    }

    s.camera.x = p.x - window.innerWidth / 2;
    s.camera.y = p.y - window.innerHeight / 2;

    if (p.isInfected) {
      let rate = 100 / 120; 
      if (difficulty === 'Khó') rate = 100 / 90;
      if (difficulty === 'Ác mộng') rate = 100 / 60;
      p.infection += rate * dt;
      if (p.infection >= 100) onGameOver(Math.floor(s.survivedTime));
    }

    // Spawn Zombies
    if (Math.random() < 0.02 * (1 + s.survivedTime / 60)) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(window.innerWidth, window.innerHeight);
      let zHp = 50;
      if (difficulty === 'Khó') zHp = 75;
      if (difficulty === 'Ác mộng') zHp = 100;
      s.zombies.push({
        id: Math.random().toString(),
        x: p.x + Math.cos(angle) * dist,
        y: p.y + Math.sin(angle) * dist,
        radius: 20, hp: zHp, maxHp: zHp,
        speed: 100 + Math.random() * 50, combo: 0, lastAttackTime: 0, state: 'chase', trapTimer: 0
      });
    }

    // Spawn Resources
    if (Math.random() < 0.05) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(window.innerWidth, window.innerHeight);
      const typeRand = Math.random();
      let type: Resource['type'] = 'wood';
      if (typeRand < 0.3) type = 'herb';
      else if (typeRand < 0.6) type = 'stone';
      else if (typeRand < 0.8) type = 'vine';
      else if (typeRand < 0.9) type = 'scrap';

      s.resources.push({
        id: Math.random().toString(),
        x: p.x + Math.cos(angle) * dist,
        y: p.y + Math.sin(angle) * dist,
        radius: 15, type
      });
    }

    // Update Zombies
    s.zombies.forEach(z => {
      if (z.state === 'trapped') {
        z.trapTimer -= dt;
        if (z.trapTimer <= 0) z.state = 'chase';
        return; // Skip movement and attack if trapped
      }

      const dx = p.x - z.x;
      const dy = p.y - z.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      let hitStruct = false;
      s.structures.forEach(struct => {
        const sdx = struct.x - z.x;
        const sdy = struct.y - z.y;
        const sDist = Math.sqrt(sdx * sdx + sdy * sdy);
        
        if (sDist < z.radius + struct.radius) {
          if (struct.type === 'wall') {
            hitStruct = true;
            if (performance.now() - z.lastAttackTime > 1000) {
              struct.hp -= 10;
              z.lastAttackTime = performance.now();
            }
          } else if (struct.type === 'spike_trap') {
            z.hp -= 50;
            struct.hp -= 20; // Trap degrades
            z.x -= (sdx / sDist) * 20; // Knockback
            z.y -= (sdy / sDist) * 20;
          } else if (struct.type === 'bear_trap') {
            z.state = 'trapped';
            z.trapTimer = 5;
            z.hp -= 20;
            struct.hp = 0; // Destroy trap
          }
        }
      });

      if (!hitStruct && dist > z.radius + p.radius) {
        z.x += (dx / dist) * z.speed * dt;
        z.y += (dy / dist) * z.speed * dt;
      } else if (dist <= z.radius + p.radius) {
        if (performance.now() - z.lastAttackTime > 1000) {
          z.combo += 1;
          z.lastAttackTime = performance.now();
          let dmg = 5;
          let infChance = 0;
          if (difficulty === 'Khó' && z.combo < 3) infChance = 0.1;
          if (difficulty === 'Ác mộng' && z.combo < 3) infChance = 0.5;
          if (z.combo === 3) {
            dmg = 15;
            if (difficulty !== 'Dễ') infChance = 1.0;
            z.combo = 0;
          }
          p.hp -= dmg;
          if (Math.random() < infChance) p.isInfected = true;
          if (p.hp <= 0) onGameOver(Math.floor(s.survivedTime));
        }
      }
    });

    // Update NPCs
    s.npcs.forEach(npc => {
      if (npc.state === 'follow') {
        const dx = p.x - npc.x;
        const dy = p.y - npc.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 100) {
          npc.x += (dx / dist) * 200 * dt;
          npc.y += (dy / dist) * 200 * dt;
        }
        // NPC attacks nearby zombies
        s.zombies.forEach(z => {
          const zdx = z.x - npc.x;
          const zdy = z.y - npc.y;
          if (Math.sqrt(zdx * zdx + zdy * zdy) < 60 && performance.now() - npc.lastAttackTime > 1000) {
            z.hp -= 20;
            npc.lastAttackTime = performance.now();
          }
        });
      } else if (npc.state === 'attack') {
        const dx = p.x - npc.x;
        const dy = p.y - npc.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 40) {
          npc.x += (dx / dist) * 220 * dt;
          npc.y += (dy / dist) * 220 * dt;
        } else if (performance.now() - npc.lastAttackTime > 1000) {
          p.hp -= 10;
          npc.lastAttackTime = performance.now();
          if (p.hp <= 0) onGameOver(Math.floor(s.survivedTime));
        }
      }
    });

    s.zombies = s.zombies.filter(z => z.hp > 0);
    s.structures = s.structures.filter(st => st.hp > 0);
    s.npcs = s.npcs.filter(n => n.hp > 0);

    // Collect Resources
    let collected = { herb: 0, wood: 0, stone: 0, scrap: 0, vine: 0 };
    s.resources = s.resources.filter(r => {
      if (Math.sqrt((p.x - r.x)**2 + (p.y - r.y)**2) < p.radius + r.radius) {
        collected[r.type]++;
        return false;
      }
      return true;
    });

    if (Object.values(collected).some(v => v > 0)) {
      setInv(prev => ({
        ...prev,
        herb: prev.herb + collected.herb,
        wood: prev.wood + collected.wood,
        stone: prev.stone + collected.stone,
        scrap: prev.scrap + collected.scrap,
        vine: prev.vine + collected.vine,
      }));
    }

    // Update Particles
    s.particles = s.particles.filter(pt => {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.z > 0) pt.vz -= 500 * dt; // Gravity
      else pt.z = 0;
      return pt.life > 0;
    });

    if (Math.floor(s.survivedTime * 10) % 2 === 0) {
      setStats({ hp: p.hp, infection: p.infection, isInfected: p.isInfected, hallucination: p.hallucination, weapon: p.weapon });
      setTime(Math.floor(s.survivedTime));
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const s = state.current;
    const cx = s.camera.x;
    const cy = s.camera.y;

    // Background
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Grid (Isometric feel)
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 2;
    const gs = 100;
    ctx.beginPath();
    for (let x = -cx % gs; x < ctx.canvas.width; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, ctx.canvas.height); }
    for (let y = -cy % gs; y < ctx.canvas.height; y += gs) { ctx.moveTo(0, y); ctx.lineTo(ctx.canvas.width, y); }
    ctx.stroke();

    // Sort entities by Y for 2.5D depth sorting
    const renderables: any[] = [
      ...s.structures.map(st => ({ ...st, renderType: 'structure' })),
      ...s.resources.map(r => ({ ...r, renderType: 'resource' })),
      ...s.zombies.map(z => ({ ...z, renderType: 'zombie' })),
      ...s.npcs.map(n => ({ ...n, renderType: 'npc' })),
      { ...s.player, renderType: 'player' }
    ].sort((a, b) => a.y - b.y);

    // Draw Shadows first
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    renderables.forEach(ent => {
      ctx.beginPath();
      ctx.ellipse(ent.x - cx, ent.y - cy, ent.radius, ent.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Entities
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    renderables.forEach(ent => {
      const px = ent.x - cx;
      const py = ent.y - cy;

      if (ent.renderType === 'structure') {
        if (ent.type === 'wall') {
          drawIsometricBox(ctx, px - 20, py, 40, 20, 60, '#a16207', '#78350f', '#451a03');
        } else if (ent.type === 'spike_trap') {
          ctx.fillStyle = '#71717a';
          ctx.beginPath();
          ctx.moveTo(px - 15, py); ctx.lineTo(px, py - 30); ctx.lineTo(px + 15, py);
          ctx.fill(); ctx.stroke();
        } else if (ent.type === 'bear_trap') {
          ctx.fillStyle = '#3f3f46';
          ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI, true); ctx.fill(); ctx.stroke();
        } else if (ent.type === 'supply_crate') {
          drawIsometricBox(ctx, px - 15, py, 30, 30, 30, '#3b82f6', '#2563eb', '#1d4ed8');
        }
        
        // HP Bar
        if (ent.type !== 'spike_trap' && ent.type !== 'bear_trap') {
          ctx.fillStyle = 'red'; ctx.fillRect(px - 20, py - 70, 40, 5);
          ctx.fillStyle = '#22c55e'; ctx.fillRect(px - 20, py - 70, 40 * (ent.hp / ent.maxHp), 5);
        }
      } else if (ent.renderType === 'resource') {
        if (ent.type === 'herb') {
          ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(px, py - 10, ent.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (ent.type === 'wood') {
          drawIsometricCylinder(ctx, px, py, 10, 20, '#d97706', '#92400e');
        } else if (ent.type === 'stone') {
          ctx.fillStyle = '#a1a1aa'; ctx.beginPath(); ctx.arc(px, py - 5, ent.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (ent.type === 'vine') {
          ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(px, py - 5, ent.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (ent.type === 'scrap') {
          drawIsometricBox(ctx, px - 8, py, 16, 16, 10, '#9ca3af', '#6b7280', '#4b5563');
        }
      } else if (ent.renderType === 'zombie') {
        drawIsometricCylinder(ctx, px, py, ent.radius, 40, '#166534', '#14532d');
        if (ent.combo > 0) {
          ctx.fillStyle = ent.combo === 2 ? '#ef4444' : '#eab308';
          ctx.font = 'bold 20px Arial'; ctx.fillText('!', px - 5, py - 50);
        }
        if (ent.state === 'trapped') {
          ctx.fillStyle = '#ef4444'; ctx.font = 'bold 14px Arial'; ctx.fillText('TRAPPED', px - 25, py - 50);
        }
        ctx.fillStyle = 'red'; ctx.fillRect(px - 15, py - 50, 30, 4);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(px - 15, py - 50, 30 * (ent.hp / ent.maxHp), 4);
      } else if (ent.renderType === 'npc') {
        drawIsometricCylinder(ctx, px, py, ent.radius, 40, ent.state === 'follow' ? '#3b82f6' : '#ef4444', ent.state === 'follow' ? '#2563eb' : '#dc2626');
        ctx.fillStyle = 'red'; ctx.fillRect(px - 15, py - 50, 30, 4);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(px - 15, py - 50, 30 * (ent.hp / ent.maxHp), 4);
      } else if (ent.renderType === 'player') {
        drawIsometricCylinder(ctx, px, py, ent.radius, 40, s.player.isInfected ? '#8b5cf6' : '#3b82f6', s.player.isInfected ? '#6d28d9' : '#1e3a8a');
        
        // Draw Weapon
        ctx.save();
        ctx.translate(px, py - 20);
        const mouseAngle = Math.atan2(mousePos.current.y + cy - ent.y, mousePos.current.x + cx - ent.x);
        ctx.rotate(mouseAngle);
        ctx.fillStyle = '#cbd5e1';
        if (s.player.weapon === 'knife') {
          ctx.fillRect(20, -2, 15, 4);
        } else if (s.player.weapon === 'spear') {
          ctx.fillRect(20, -2, 40, 4);
        } else if (s.player.weapon === 'machete') {
          ctx.fillRect(20, -4, 25, 8);
        }
        ctx.restore();
      }
    });

    // Particles
    s.particles.forEach(pt => {
      if (pt.type === 'slash') {
        ctx.strokeStyle = pt.color; ctx.lineWidth = 4 * (pt.life / pt.maxLife);
        ctx.beginPath(); ctx.arc(pt.x - cx, pt.y - cy - pt.z, pt.size, 0, Math.PI); ctx.stroke();
      } else {
        ctx.fillStyle = pt.color; ctx.globalAlpha = pt.life / pt.maxLife;
        ctx.beginPath(); ctx.arc(pt.x - cx, pt.y - cy - pt.z, pt.size, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
    });

    // Build Mode Preview
    if (buildMode) {
      ctx.globalAlpha = 0.5;
      const px = mousePos.current.x;
      const py = mousePos.current.y;
      if (buildMode === 'wall') drawIsometricBox(ctx, px - 20, py, 40, 20, 60, '#a16207', '#78350f', '#451a03');
      else if (buildMode === 'spike_trap') { ctx.fillStyle = '#71717a'; ctx.beginPath(); ctx.moveTo(px - 15, py); ctx.lineTo(px, py - 30); ctx.lineTo(px + 15, py); ctx.fill(); }
      else if (buildMode === 'bear_trap') { ctx.fillStyle = '#3f3f46'; ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI, true); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    
    if (s.player.hallucination) {
      ctx.fillStyle = `rgba(220, 38, 38, ${Math.random() * 0.15})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
  };

  const handleClick = () => {
    const s = state.current;
    const p = s.player;
    const wx = mousePos.current.x + s.camera.x;
    const wy = mousePos.current.y + s.camera.y;

    if (buildMode) {
      if (buildMode === 'wall' && inv.wood >= 5) {
        s.structures.push({ id: Math.random().toString(), x: wx, y: wy, radius: 30, type: 'wall', hp: 100, maxHp: 100 });
        setInv(prev => ({ ...prev, wood: prev.wood - 5 }));
      } else if (buildMode === 'spike_trap' && inv.wood >= 2 && inv.vine >= 2) {
        s.structures.push({ id: Math.random().toString(), x: wx, y: wy, radius: 20, type: 'spike_trap', hp: 50, maxHp: 50 });
        setInv(prev => ({ ...prev, wood: prev.wood - 2, vine: prev.vine - 2 }));
      } else if (buildMode === 'bear_trap' && inv.scrap >= 3) {
        s.structures.push({ id: Math.random().toString(), x: wx, y: wy, radius: 20, type: 'bear_trap', hp: 20, maxHp: 20 });
        setInv(prev => ({ ...prev, scrap: prev.scrap - 3 }));
      }
      setBuildMode(null);
    } else {
      // Attack
      if (p.attackCooldown > 0) return;

      let range = 60;
      let dmg = 35;
      let arc = Math.PI / 3;
      p.attackCooldown = 0.5;

      if (p.weapon === 'spear') { range = 100; dmg = 25; arc = Math.PI / 6; p.attackCooldown = 0.4; }
      else if (p.weapon === 'machete') { range = 70; dmg = 50; arc = Math.PI / 2; p.attackCooldown = 0.8; }

      const angle = Math.atan2(wy - p.y, wx - p.x);
      s.particles.push({ x: p.x + Math.cos(angle)*30, y: p.y + Math.sin(angle)*30, z: 20, vx: 0, vy: 0, vz: 0, life: 0.2, maxLife: 0.2, color: 'white', size: 20, type: 'slash' });

      // Hit Zombies
      s.zombies.forEach(z => {
        const dist = Math.sqrt((z.x - p.x)**2 + (z.y - p.y)**2);
        let diff = Math.abs(angle - Math.atan2(z.y - p.y, z.x - p.x));
        if (diff > Math.PI) diff = 2 * Math.PI - diff;
        if (dist < range && diff < arc) {
          z.hp -= dmg; z.x += Math.cos(angle)*20; z.y += Math.sin(angle)*20;
          for(let i=0; i<5; i++) s.particles.push({ x: z.x, y: z.y, z: 20, vx: (Math.random()-0.5)*200, vy: (Math.random()-0.5)*200, vz: Math.random()*200, life: 0.5, maxLife: 0.5, color: '#dc2626', size: 3+Math.random()*3, type: 'blood' });
        }
      });

      // Hit Hostile NPCs
      s.npcs.forEach(n => {
        if (n.state === 'attack') {
          const dist = Math.sqrt((n.x - p.x)**2 + (n.y - p.y)**2);
          let diff = Math.abs(angle - Math.atan2(n.y - p.y, n.x - p.x));
          if (diff > Math.PI) diff = 2 * Math.PI - diff;
          if (dist < range && diff < arc) {
            n.hp -= dmg; n.x += Math.cos(angle)*20; n.y += Math.sin(angle)*20;
            for(let i=0; i<5; i++) s.particles.push({ x: n.x, y: n.y, z: 20, vx: (Math.random()-0.5)*200, vy: (Math.random()-0.5)*200, vz: Math.random()*200, life: 0.5, maxLife: 0.5, color: '#dc2626', size: 3+Math.random()*3, type: 'blood' });
          }
        }
      });

      // Open Supply Crates
      s.structures.forEach((st, i) => {
        if (st.type === 'supply_crate') {
          const dist = Math.sqrt((st.x - p.x)**2 + (st.y - p.y)**2);
          if (dist < range + st.radius) {
            st.hp = 0;
            // Drop random good loot
            for(let j=0; j<5; j++) {
              s.resources.push({ id: Math.random().toString(), x: st.x + (Math.random()-0.5)*40, y: st.y + (Math.random()-0.5)*40, radius: 15, type: Math.random() > 0.5 ? 'herb' : 'scrap' });
            }
          }
        }
      });
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-zinc-900 select-none font-sans">
      <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${buildMode ? 'cursor-crosshair' : 'cursor-crosshair'}`} onClick={handleClick} onContextMenu={(e) => { e.preventDefault(); setBuildMode(null); }} />
      
      {/* Event Message */}
      {eventMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-amber-500/90 text-black px-6 py-3 rounded-full font-bold text-lg shadow-[0_0_20px_rgba(245,158,11,0.5)] animate-bounce flex items-center gap-2">
          <AlertTriangle /> {eventMessage}
        </div>
      )}

      <div className="absolute top-4 left-4 flex flex-col gap-4 pointer-events-none">
        <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800 backdrop-blur-sm w-64 shadow-xl">
          <div className="flex items-center gap-2 mb-2">
            <Heart className="text-red-500 w-5 h-5" />
            <div className="flex-1 bg-zinc-800 h-4 rounded-full overflow-hidden"><div className="bg-red-500 h-full transition-all" style={{ width: `${stats.hp}%` }} /></div>
          </div>
          {stats.isInfected && (
            <div className="flex items-center gap-2">
              <Activity className="text-violet-500 w-5 h-5 animate-pulse" />
              <div className="flex-1 bg-zinc-800 h-4 rounded-full overflow-hidden"><div className="bg-violet-500 h-full transition-all" style={{ width: `${stats.infection}%` }} /></div>
            </div>
          )}
        </div>
        
        {/* Inventory */}
        <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800 backdrop-blur-sm grid grid-cols-2 gap-4 shadow-xl">
          <div className="flex items-center gap-2 text-zinc-300"><div className="w-4 h-4 rounded-full bg-green-500" /> <span className="font-bold">{inv.herb}</span></div>
          <div className="flex items-center gap-2 text-zinc-300"><div className="w-4 h-4 bg-amber-600" /> <span className="font-bold">{inv.wood}</span></div>
          <div className="flex items-center gap-2 text-zinc-300"><div className="w-4 h-4 rounded-full bg-zinc-400" /> <span className="font-bold">{inv.stone}</span></div>
          <div className="flex items-center gap-2 text-zinc-300"><div className="w-4 h-4 bg-zinc-500" /> <span className="font-bold">{inv.scrap}</span></div>
          <div className="flex items-center gap-2 text-zinc-300"><div className="w-4 h-4 rounded-full bg-green-700" /> <span className="font-bold">{inv.vine}</span></div>
        </div>
      </div>

      <div className="absolute top-4 right-4 bg-zinc-900/80 p-4 rounded-xl border border-zinc-800 backdrop-blur-sm pointer-events-none shadow-xl">
        <div className="flex items-center gap-2 text-2xl font-black text-zinc-100"><Clock className="w-6 h-6 text-red-500" />{Math.floor(time / 60).toString().padStart(2, '0')}:{(time % 60).toString().padStart(2, '0')}</div>
        <div className="text-sm text-zinc-400 text-right mt-1 uppercase tracking-widest">{difficulty}</div>
      </div>

      {/* Crafting & Building Menu */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        <div className="bg-zinc-900/90 border border-zinc-800 p-2 rounded-2xl flex gap-2 shadow-2xl backdrop-blur-md">
          {/* Medical */}
          <button onClick={() => { if(inv.herb>=2) { setInv(p=>({...p,herb:p.herb-2})); state.current.player.hp=Math.min(100,state.current.player.hp+30); } }} disabled={inv.herb < 2} className="p-3 rounded-xl flex flex-col items-center gap-1 hover:bg-zinc-800 disabled:opacity-30 transition-colors w-20">
            <Plus className="text-red-500 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Băng gạc<br/>(2 Cỏ)</span>
          </button>
          <button onClick={() => { if(inv.herb>=5 && stats.isInfected) { setInv(p=>({...p,herb:p.herb-5})); state.current.player.infection=0; state.current.player.hallucination=true; state.current.player.hallucinationTimer=10; } }} disabled={inv.herb < 5 || !stats.isInfected} className="p-3 rounded-xl flex flex-col items-center gap-1 hover:bg-zinc-800 disabled:opacity-30 transition-colors w-20">
            <Syringe className="text-violet-500 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Thuốc giải<br/>(5 Cỏ)</span>
          </button>
          
          <div className="w-px bg-zinc-800 mx-1" />
          
          {/* Weapons */}
          <button onClick={() => { if(inv.wood>=2 && inv.stone>=1) { setInv(p=>({...p,wood:p.wood-2, stone:p.stone-1})); state.current.player.weapon='spear'; } }} disabled={inv.wood < 2 || inv.stone < 1 || stats.weapon === 'spear'} className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors w-20 ${stats.weapon === 'spear' ? 'bg-zinc-800 border border-zinc-600' : 'hover:bg-zinc-800 disabled:opacity-30'}`}>
            <Sword className="text-zinc-300 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Giáo<br/>(2G, 1Đ)</span>
          </button>
          <button onClick={() => { if(inv.scrap>=3 && inv.wood>=1) { setInv(p=>({...p,scrap:p.scrap-3, wood:p.wood-1})); state.current.player.weapon='machete'; } }} disabled={inv.scrap < 3 || inv.wood < 1 || stats.weapon === 'machete'} className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors w-20 ${stats.weapon === 'machete' ? 'bg-zinc-800 border border-zinc-600' : 'hover:bg-zinc-800 disabled:opacity-30'}`}>
            <Sword className="text-zinc-100 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Machete<br/>(3S, 1G)</span>
          </button>

          <div className="w-px bg-zinc-800 mx-1" />

          {/* Building */}
          <button onClick={() => setBuildMode('wall')} disabled={inv.wood < 5} className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors w-20 ${buildMode === 'wall' ? 'bg-amber-900/50 border border-amber-700' : 'hover:bg-zinc-800 disabled:opacity-30'}`}>
            <Shield className="text-amber-600 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Tường gỗ<br/>(5 Gỗ)</span>
          </button>
          <button onClick={() => setBuildMode('spike_trap')} disabled={inv.wood < 2 || inv.vine < 2} className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors w-20 ${buildMode === 'spike_trap' ? 'bg-amber-900/50 border border-amber-700' : 'hover:bg-zinc-800 disabled:opacity-30'}`}>
            <Hammer className="text-zinc-400 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Chông<br/>(2G, 2D)</span>
          </button>
          <button onClick={() => setBuildMode('bear_trap')} disabled={inv.scrap < 3} className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors w-20 ${buildMode === 'bear_trap' ? 'bg-amber-900/50 border border-amber-700' : 'hover:bg-zinc-800 disabled:opacity-30'}`}>
            <Hammer className="text-zinc-500 w-6 h-6" /><span className="text-[10px] font-bold text-center leading-tight text-zinc-400">Bẫy gấu<br/>(3 Sắt)</span>
          </button>
        </div>
      </div>

      {stats.hallucination && <div className="absolute inset-0 pointer-events-none flex items-center justify-center"><h2 className="text-red-500 text-8xl font-black animate-bounce opacity-30 mix-blend-overlay tracking-widest">ẢO GIÁC</h2></div>}
    </div>
  );
}
