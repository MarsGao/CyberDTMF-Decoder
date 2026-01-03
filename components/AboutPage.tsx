import React from 'react';
import { Activity, Radio, Cpu, Phone } from 'lucide-react';
import { KEYPAD_GRID, LOW_FREQUENCIES, HIGH_FREQUENCIES } from '../types';

const AboutPage: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto animate-in fade-in duration-500">
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Section 1: Core Concept */}
        <section className="col-span-1 md:col-span-2 border border-cyan-900/50 bg-slate-950/80 rounded-lg p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-20">
            <Activity size={100} className="text-cyan-500" />
          </div>
          <h2 className="text-xl font-bold font-tech text-cyan-400 mb-4 flex items-center gap-2">
            <Radio size={20} /> 核心原理：什么是 DTMF？
          </h2>
          <div className="text-slate-300 text-sm leading-relaxed space-y-3 font-mono">
            <p>
              <strong className="text-white">双音多频 (DTMF)</strong> 是电话系统中用于信号传导的技术。
              当你按下一个电话键时，并不是发送一个简单的“哔”声，而是同时发送<span className="text-cyan-400">两个不同频率的正弦波</span>。
            </p>
            <p>
              这就好比是一个坐标系：一个代表“行”的低频信号，和一个代表“列”的高频信号。
              接收端通过分析这两个频率的组合，就能精准定位你按下了哪个键。
            </p>
          </div>
        </section>

        {/* Section 2: Frequency Matrix Visual */}
        <section className="border border-slate-800 bg-slate-900/50 rounded-lg p-6">
          <div className="text-[10px] text-slate-500 font-tech mb-4 uppercase tracking-widest">Frequency_Matrix_Map</div>
          <div className="relative">
            {/* Headers */}
            <div className="grid grid-cols-5 gap-2 mb-2 text-center text-xs text-cyan-600 font-mono">
              <div></div>
              {HIGH_FREQUENCIES.map(f => <div key={f}>{f}Hz</div>)}
            </div>
            
            {LOW_FREQUENCIES.map((rowFreq, rowIdx) => (
              <div key={rowFreq} className="grid grid-cols-5 gap-2 mb-2 items-center text-center">
                <div className="text-xs text-cyan-600 font-mono">{rowFreq}Hz</div>
                {KEYPAD_GRID[rowIdx].map((key, colIdx) => (
                  <div key={key} className="bg-slate-800 border border-slate-700 rounded py-2 text-slate-200 font-bold shadow-sm text-sm">
                    {key}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-400 italic">
            例如：按下按键 "9"，实际上是播放 852Hz (行) 和 1477Hz (列) 的混合音。
          </p>
        </section>

        {/* Section 3: Technical Implementation */}
        <section className="border border-slate-800 bg-slate-900/50 rounded-lg p-6">
          <h2 className="text-lg font-bold font-tech text-cyan-400 mb-4 flex items-center gap-2">
            <Cpu size={18} /> 这个程序是如何识别的？
          </h2>
          <div className="text-slate-300 text-sm leading-relaxed space-y-3 font-mono">
            <ul className="list-disc list-inside space-y-2 marker:text-cyan-500">
              <li>
                <strong className="text-white">采样 (Sampling):</strong> 麦克风以每秒 44100 次以上的频率捕捉空气振动。
              </li>
              <li>
                <strong className="text-white">FFT 变换:</strong> 使用“快速傅里叶变换”算法，将时域的波形（声音随时间的变化）转换为频域图谱（声音中包含哪些频率）。
              </li>
              <li>
                <strong className="text-white">信噪比分析 (SNR):</strong> 程序不仅仅寻找“最响”的声音，而是寻找显著高于背景噪音的“尖峰”频率。
              </li>
              <li>
                <strong className="text-white">矩阵匹配:</strong> 一旦锁定了一个低频和一个高频峰值，程序就在上述矩阵中查找对应的字符。
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4: IVR Context */}
        <section className="col-span-1 md:col-span-2 border-t border-slate-800 pt-6 mt-2">
          <h2 className="text-lg font-bold font-tech text-blue-400 mb-4 flex items-center gap-2">
            <Phone size={18} /> 电话客服系统 (IVR) 是如何实现的？
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-400 font-mono">
            <p>
              当你拨打客服电话听到“中文服务请按1”时，这是一套 <strong className="text-slate-200">交互式语音应答 (IVR)</strong> 系统。
              虽然我们这个网页是通过“听”声音来解码，但在真实的电信网络中，DTMF 信号通常不作为音频传输，而是作为<strong className="text-slate-200">信令 (Signaling)</strong> 传输。
            </p>
            <p>
              在现代 VoIP (网络电话) 环境中，这些按键信息被封装在数据包中（如 RFC 2833 协议）。交换机不需要“听”声音，而是直接读取数据包中的指令。这比音频识别更准确，不受背景噪音影响。
            </p>
          </div>
        </section>

      </div>
      
      <div className="mt-8 text-center text-[10px] text-slate-600 font-tech">
        EDUCATIONAL_MODULE_V1.0 // AUTHORIZED_ACCESS_ONLY
      </div>
    </div>
  );
};

export default AboutPage;