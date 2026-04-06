"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { planetData } from "@/components/planet-data";

const SpaceScene = dynamic(() => import("@/components/space-scene"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-0 bg-space-radial">
      <div className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_center,rgba(124,199,255,0.12),transparent_45%)]" />
    </div>
  )
});

gsap.registerPlugin(ScrollTrigger);

export function StoryShell() {
  const [activeKey, setActiveKey] = useState(planetData[0].key);
  const [storyProgress, setStoryProgress] = useState(0);
  const sectionsRef = useRef([]);

  useEffect(() => {
    const sections = sectionsRef.current.filter(Boolean);

    const triggers = sections.map((section) =>
      ScrollTrigger.create({
        trigger: section,
        start: "top center",
        end: "bottom center",
        onEnter: () => setActiveKey(section.dataset.key),
        onEnterBack: () => setActiveKey(section.dataset.key)
      })
    );

    const progressTrigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => setStoryProgress(self.progress)
    });

    return () => {
      triggers.forEach((trigger) => trigger.kill());
      progressTrigger.kill();
    };
  }, []);

  const activePlanet = useMemo(
    () => planetData.find((planet) => planet.key === activeKey) ?? planetData[0],
    [activeKey]
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-space-radial">
      <SpaceScene activeKey={activeKey} storyProgress={storyProgress} />

      <div className="pointer-events-none fixed inset-0 z-20">
        <div className="mx-auto flex h-full max-w-[1600px] flex-col justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex justify-end">
            <motion.aside
              key={activePlanet.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              drag
              dragMomentum={false}
              dragElastic={0.08}
              className="pointer-events-auto glass-panel max-w-[340px] cursor-grab rounded-[24px] p-4 active:cursor-grabbing sm:p-5"
            >
              <p className="mb-2 text-[10px] uppercase tracking-[0.32em] text-cosmos-gold">Object Data</p>
              <h2 className="font-display text-2xl text-white sm:text-3xl">{activePlanet.name}</h2>
              <p className="mt-2 text-sm leading-6 text-cosmos-300">{activePlanet.description}</p>
              <dl className="mt-4 grid gap-2 text-sm">
                <Fact label="Object Type" value={activePlanet.type} />
                <Fact label="Distance from Earth" value={activePlanet.distance} />
                <Fact label="Orbit Period" value={activePlanet.orbitPeriod} />
                <Fact label="Orbit Radius" value={activePlanet.orbitRadius} />
                <Fact label="Atmosphere" value={activePlanet.atmosphere} />
                <Fact label="Moons / Companions" value={activePlanet.moons} />
                <Fact label="Temperature" value={activePlanet.temperature} />
              </dl>
            </motion.aside>
          </div>

          <div className="pointer-events-auto glass-panel overflow-x-auto rounded-full p-2">
            <div className="flex min-w-max gap-2">
              {planetData.map((planet) => (
                <a
                  key={planet.key}
                  href={`#${planet.key}`}
                  className={`rounded-full px-4 py-2 text-xs transition ${
                    activeKey === planet.key ? "bg-white/12 text-white" : "bg-transparent text-cosmos-300"
                  }`}
                >
                  {planet.name}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <main className="story-track pointer-events-none relative z-10">
        {planetData.map((planet, index) => (
          <section
            key={planet.key}
            id={planet.key}
            data-key={planet.key}
            ref={(node) => {
              sectionsRef.current[index] = node;
            }}
            className="story-step pointer-events-none flex min-h-screen items-end px-4 pb-24 pt-28 sm:px-6 lg:px-8"
          >
            <motion.article
              initial={{ opacity: 0.45, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ amount: 0.45, once: false }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="glass-panel pointer-events-none max-w-xl rounded-[30px] p-5 sm:p-7"
            >
              <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-cosmos-gold">
                Stop {String(index + 1).padStart(2, "0")}
              </p>
              <h2 className="font-display text-4xl leading-none text-white sm:text-5xl">{planet.name}</h2>
              <p className="mt-4 text-sm leading-7 text-cosmos-300 sm:text-base">{planet.description}</p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs text-cosmos-300">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">{planet.type}</span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">{planet.distance}</span>
              </div>
            </motion.article>
          </section>
        ))}
      </main>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
      <dt className="text-[10px] uppercase tracking-[0.28em] text-cosmos-400">{label}</dt>
      <dd className="mt-1 text-cosmos-200">{value}</dd>
    </div>
  );
}
