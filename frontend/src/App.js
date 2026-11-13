import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home          from './pages/Home';
import Login         from './pages/Login';
import Dashboard     from './pages/Dashboard';
import BranchPage    from './pages/BranchPage';
import SubjectPage   from './pages/SubjectPage';
import EditProfile   from './pages/EditProfile';
import RequireAuth    from './components/RequireAuth';

//Admin Pages
import Admin from './pages/Admin';

// Electronics — DSP
import DiscreteSignals    from './pages/experiments/electronics/DSP/DiscreteSignals';
import LinearConvolution  from './pages/experiments/electronics/DSP/LinearConvolution';
import FrequencyResponse  from './pages/experiments/electronics/DSP/FrequencyResponse';
import DFT               from './pages/experiments/electronics/DSP/DFT';
import CircularConvolution from './pages/experiments/electronics/DSP/CircularConvolution';
import FFT from './pages/experiments/electronics/DSP/FFT';
import ZeroPadding from './pages/experiments/electronics/DSP/ZeroPadding';
import ButterworthFilter from './pages/experiments/electronics/DSP/ButterworthFilter';
import UpDownSampling from './pages/experiments/electronics/DSP/UpDownSampling';
import Quantization from './pages/experiments/electronics/DSP/Quantization';
// import FFT               from './pages/experiments/electronics/DSP/FFT';
// import ZeroPadding       from './pages/experiments/electronics/DSP/ZeroPadding';
// import Butterworth       from './pages/experiments/electronics/DSP/ButterworthFilter';
// import UpDownSampling    from './pages/experiments/electronics/DSP/UpDownSampling';

// Electronics — DLD
import DigitalComponents from './pages/experiments/electronics/DLD/DigitalComponents';
import LogicGates from './pages/experiments/electronics/DLD/LogicGates';
import UniversalGates from './pages/experiments/electronics/DLD/UniversalGates';
// import LogicGates    from './pages/experiments/electronics/DLD/LogicGates';
// import FlipFlop      from './pages/experiments/electronics/DLD/FlipFlop';

// CS — DS
// import Sorting    from './pages/experiments/cs/DS/Sorting';
// import StackQueue from './pages/experiments/cs/DS/StackQueue';
// import BST        from './pages/experiments/cs/DS/BST';

function App() {
  return (
    <Router>
      <Routes>
        {/* Main pages */}
        <Route path="/"          element={<Home />} />
        <Route path="/login"     element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/branch/:branch"  element={<BranchPage />} />
        <Route path="/subject/:id"     element={<SubjectPage />} />
        <Route path="/edit-profile"    element={<RequireAuth><EditProfile /></RequireAuth>} />

        {/*Admin Pages*/ }
        <Route path="/admin" element={<Admin />} />

        {/* Electronics — DSP */}
        <Route path="/experiment/electronics/dsp/discrete-signals"    element={<RequireAuth><DiscreteSignals /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/linear-convolution"  element={<RequireAuth><LinearConvolution /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/frequency-response" element={<RequireAuth><FrequencyResponse /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/dft" element={<RequireAuth><DFT /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/circular-convolution" element={<RequireAuth><CircularConvolution /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/fft" element={<RequireAuth><FFT /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/zero-padding" element={<RequireAuth><ZeroPadding /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/butterworth-filter" element={<RequireAuth><ButterworthFilter /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/up-down-sampling" element={<RequireAuth><UpDownSampling /></RequireAuth>} />
        <Route path="/experiment/electronics/dsp/quantization" element={<RequireAuth><Quantization /></RequireAuth>} />
        {/* <Route path="/experiment/electronics/dsp/frequency-response"  element={<FrequencyResponse />} />
        <Route path="/experiment/electronics/dsp/dft"                 element={<DFT />} />
        <Route path="/experiment/electronics/dsp/circular-convolution" element={<CircularConv />} />
        <Route path="/experiment/electronics/dsp/fft"                 element={<FFT />} />
        <Route path="/experiment/electronics/dsp/zero-padding"        element={<ZeroPadding />} />
        <Route path="/experiment/electronics/dsp/butterworth-filter"  element={<Butterworth />} />
        <Route path="/experiment/electronics/dsp/up-down-sampling"    element={<UpDownSampling />} /> */}

        {/* Electronics — DLD */}
        <Route path="/experiment/electronics/dld/digital-components" element={<RequireAuth><DigitalComponents /></RequireAuth>} />
        <Route path="/experiment/electronics/dld/logic-gates" element={<RequireAuth><LogicGates /></RequireAuth>} />
        <Route path="/experiment/electronics/dld/universal-gates" element={<RequireAuth><UniversalGates /></RequireAuth>} />
        {/* <Route path="/experiment/electronics/dld/logic-gates" element={<LogicGates />} />
        <Route path="/experiment/electronics/dld/flipflop"    element={<FlipFlop />} /> */}

        {/* CS — Data Structures */}
        {/* <Route path="/experiment/cs/ds/sorting"     element={<Sorting />} />
        <Route path="/experiment/cs/ds/stack-queue" element={<StackQueue />} />
        <Route path="/experiment/cs/ds/bst"         element={<BST />} /> */}
      </Routes>
    </Router>
  );
}

export default App;