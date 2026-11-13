const mongoose = require('mongoose');
require('dotenv').config();
const Subject = require('./models/Subject');
const Experiment = require('./models/Experiment');

const subjects = [
  {
    branch: 'electronics',
    name: 'Digital Logic Design',
    code: 'DLD',
    icon: '⚡',
    order: 1,
    description: 'Study of digital circuits, logic gates, Boolean algebra, combinational & sequential logic design.'
  },
  {
    branch: 'electronics',
    name: 'Digital Signal Processing',
    code: 'DSP',
    icon: '📡',
    order: 2,
    description: 'Analysis and processing of digital signals including sampling, DFT, FFT and digital filters.'
  },
  {
    branch: 'electronics',
    name: 'Analog Electronics',
    code: 'AE',
    icon: '🔌',
    order: 3,
    description: 'Study of analog circuits including diodes, transistors, amplifiers and op-amps.'
  },
  {
    branch: 'electronics',
    name: 'Microprocessors & Microcontrollers',
    code: 'MPM',
    icon: '🖥️',
    order: 4,
    description: 'Architecture and programming of 8085 microprocessor and 8051 microcontroller.'
  },
  {
    branch: 'electronics',
    name: 'Electronic Devices & Circuits',
    code: 'EDC',
    icon: '🔋',
    order: 5,
    description: 'Study of semiconductor devices, PN junction diode, BJT, FET and their applications.'
  }
];

const experimentData = [
    {
    subjectCode: 'DLD',
    experiments: [
            {
        name: 'Realisation of Basic Gates using Universal Gates (NAND & NOR)',
        order: 2,
        path: '/experiment/electronics/dld/universal-gates',
        aim: 'To realise AND, OR and NOT gates using only the universal gates NAND and NOR.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'NAND and NOR are universal gates. Any gate can be built from them using De Morgan laws.',
        procedure: ['Use the Gate Converter', 'Play Pick the Circuit', 'Complete the hardware missions'],
        simulation: { type: 'universal-gates' },
        pretest: [
          { question: 'Which two gates are universal?', options: ['AND, OR','XOR, XNOR','NAND, NOR','NOT, OR'], correct: 2 },
        ],
        posttest: [
          { question: 'Minimum NAND gates to make an AND gate?', options: ['1','2','3','4'], correct: 1 },
        ],
        references: ['Morris Mano - Digital Design'],
        contributors: ['Prof. Trushna Deotale - GHRCE', 'Prof. Payal Ghutke - GHRCE']
      }
    ]
  },
  {
    subjectCode: 'DSP',
    experiments: [
      {
        name: 'Generation of Discrete-Time Signals',
        order: 1,
        path: '/experiment/electronics/dsp/discrete-signals',
        aim: 'To generate and visualize basic discrete-time signals.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'A discrete-time signal is defined only at integer values x[n].',
        procedure: ['Select signal type', 'Observe stem plot', 'Note characteristics'],
        simulation: { type: 'discrete-signals' },
        pretest: [
          { question: 'Discrete signal is defined at?', options: ['All instants','Integer values','Real values','Complex values'], correct: 1 },
          { question: 'Unit impulse δ[n]=1 when?', options: ['n>0','n<0','n=0','n=1'], correct: 2 },
        ],
        posttest: [
          { question: 'Ramp sequence r[n] is?', options: ['n·u[n]','u[n]','δ[n]','aⁿ'], correct: 0 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Linear Convolution of Two Sequences',
        order: 2,
        path: '/experiment/electronics/dsp/linear-convolution',
        aim: 'To compute linear convolution of two sequences.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Convolution determines output of LTI system. y[n] = x[n]*h[n]',
        procedure: ['Enter x[n]', 'Enter h[n]', 'Compute convolution', 'Observe output'],
        simulation: { type: 'linear-convolution' },
        pretest: [
          { question: 'Output length for N and M length sequences?', options: ['N+M','N+M-1','N*M','N-M'], correct: 1 },
        ],
        posttest: [
          { question: 'Convolution in frequency domain is?', options: ['Addition','Multiplication','Division','Subtraction'], correct: 1 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Frequency Response of First Order System',
        order: 3,
        path: '/experiment/electronics/dsp/frequency-response',
        aim: 'To compute frequency response of first-order discrete-time system.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Frequency response shows how system modifies amplitude and phase.',
        procedure: ['Set pole value a', 'Observe magnitude response', 'Observe phase response'],
        simulation: { type: 'frequency-response' },
        pretest: [
          { question: 'For stability, pole must be?', options: ['Outside unit circle','Inside unit circle','On unit circle','At origin'], correct: 1 },
        ],
        posttest: [
          { question: 'First order system with 0<a<1 behaves as?', options: ['High pass','Low pass','Band pass','Band stop'], correct: 1 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'DFT — Magnitude and Phase Spectrum',
        order: 4,
        path: '/experiment/electronics/dsp/dft',
        aim: 'To compute DFT and plot magnitude and phase spectra.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'DFT converts finite sequence to frequency domain.',
        procedure: ['Enter sequence', 'Compute DFT', 'Plot magnitude', 'Plot phase'],
        simulation: { type: 'dft' },
        pretest: [
          { question: 'DFT converts signal to?', options: ['Time domain','Frequency domain','Spatial domain','None'], correct: 1 },
        ],
        posttest: [
          { question: 'FFT is preferred over DFT because?', options: ['More accurate','Faster computation','Simpler','Less memory'], correct: 1 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Circular Convolution using DFT-IDFT',
        order: 5,
        path: '/experiment/electronics/dsp/circular-convolution',
        aim: 'To compute circular convolution using DFT and IDFT.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Circular convolution treats sequences as periodic.',
        procedure: ['Enter sequences', 'Compute DFT', 'Multiply DFTs', 'Apply IDFT'],
        simulation: { type: 'circular-convolution' },
        pretest: [
          { question: 'Circular convolution assumes sequences are?', options: ['Finite','Infinite','Periodic','Causal'], correct: 2 },
        ],
        posttest: [
          { question: 'To match linear convolution, apply?', options: ['Upsampling','Zero padding','Downsampling','Windowing'], correct: 1 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'DFT and IDFT using FFT Algorithm',
        order: 6,
        path: '/experiment/electronics/dsp/fft',
        aim: 'To compute DFT and IDFT using FFT algorithm.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'FFT reduces DFT computation from O(N²) to O(N log N).',
        procedure: ['Enter sequence', 'Compute FFT', 'Compute IFFT', 'Verify reconstruction'],
        simulation: { type: 'fft' },
        pretest: [
          { question: 'FFT complexity is?', options: ['O(N)','O(N²)','O(N log N)','O(log N)'], correct: 2 },
        ],
        posttest: [
          { question: 'Butterfly operation uses?', options: ['Twiddle factor','Impulse','Step','Ramp'], correct: 0 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Zero Padding and its Effect on DFT',
        order: 7,
        path: '/experiment/electronics/dsp/zero-padding',
        aim: 'To illustrate zero padding effect on DFT spectrum.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Zero padding appends zeros to increase DFT points for smoother spectrum.',
        procedure: ['Enter sequence', 'Compute DFT without padding', 'Add zeros', 'Compare spectra'],
        simulation: { type: 'zero-padding' },
        pretest: [
          { question: 'Zero padding improves?', options: ['True resolution','Spectral appearance','Signal energy','Frequency'], correct: 1 },
        ],
        posttest: [
          { question: 'Zero padding does NOT improve?', options: ['Spectral smoothness','Peak visibility','True resolution','Plot appearance'], correct: 2 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Butterworth Low Pass and High Pass Filter',
        order: 8,
        path: '/experiment/electronics/dsp/butterworth-filter',
        aim: 'To design Butterworth LPF and HPF and study responses.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Butterworth filter has maximally flat passband response.',
        procedure: ['Set filter order', 'Set cutoff frequency', 'Select LPF/HPF', 'Observe response'],
        simulation: { type: 'butterworth' },
        pretest: [
          { question: 'Butterworth filter passband is?', options: ['Rippled','Maximally flat','Equiripple','Random'], correct: 1 },
        ],
        posttest: [
          { question: 'At cutoff frequency, magnitude drops by?', options: ['1dB','3dB','6dB','10dB'], correct: 1 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      },
      {
        name: 'Up Sampling and Down Sampling',
        order: 9,
        path: '/experiment/electronics/dsp/up-down-sampling',
        aim: 'To study up sampling and down sampling of discrete sequences.',
        apparatus: ['Computer with browser', 'Virtual Lab Platform'],
        theory: 'Upsampling inserts zeros between samples. Downsampling keeps every Mth sample.',
        procedure: ['Enter signal', 'Select factor', 'Apply up/down sampling', 'Compare signals'],
        simulation: { type: 'up-down-sampling' },
        pretest: [
          { question: 'Downsampling is also called?', options: ['Interpolation','Decimation','Quantization','Sampling'], correct: 1 },
        ],
        posttest: [
          { question: 'Before downsampling, apply?', options: ['HPF','BPF','Anti-aliasing LPF','No filter'], correct: 2 },
        ],
        references: ['Proakis & Manolakis - DSP'],
        contributors: ['Prof. B. Patil - GHRCE']
      }
    ]
  },
  {
    subjectCode: 'AE',
    experiments: [
      {
        name: "Circuit Simulator — Ohm's Law",
        order: 1,
        path: '/experiment/electronics/ae/circuit',
        aim: "To verify Ohm's Law — V = IR.",
        apparatus: ['Computer with browser', 'Virtual Circuit Simulator'],
        theory: "Ohm's Law: V = I × R. Current is proportional to voltage.",
        procedure: ['Set voltage', 'Set resistance', 'Observe current', 'Verify V=IR'],
        simulation: { type: 'circuit' },
        pretest: [
          { question: "Ohm's Law formula?", options: ['V=IR','V=I/R','I=VR','R=VI'], correct: 0 },
        ],
        posttest: [
          { question: 'If R doubles, current?', options: ['Doubles','Halves','Same','Zero'], correct: 1 },
        ],
        references: ['Boylestad - Electronic Devices'],
        contributors: ['Prof. C. Deshmukh - GHRCE']
      }
    ]
  }
];

// ── Main seed function ──────────────────────────────
async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear old data
    await Subject.deleteMany({ branch: 'electronics' });
    await Experiment.deleteMany({});
    console.log('🗑️  Cleared old data');

    // Insert subjects
    const insertedSubjects = await Subject.insertMany(subjects);
    console.log(`✅ Inserted ${insertedSubjects.length} subjects`);

    // Map code → _id
    const subjectMap = {};
    insertedSubjects.forEach(s => { subjectMap[s.code] = s._id; });

    // Insert experiments
    for (const group of experimentData) {
      const subjectId = subjectMap[group.subjectCode];
      if (!subjectId) {
        console.log(`⚠️  Subject not found: ${group.subjectCode}`);
        continue;
      }
      const exps = group.experiments.map(e => ({ ...e, subjectId }));
      await Experiment.insertMany(exps);
      console.log(`✅ Inserted ${exps.length} experiments for ${group.subjectCode}`);
    }

    console.log('\n🎉 Database seeded successfully!');
    process.exit(0);

  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seedDatabase();