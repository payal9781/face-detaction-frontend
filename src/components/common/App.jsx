import React from 'react'
import Layout from '../layout/Layout'
import Upload from './Upload'
import FaceSimilarity from './FaceSimilarity'

function App() {
  return (
    <Layout>
      <div className="space-y-8">
        <Upload />
        <FaceSimilarity />
      </div>
    </Layout>
  )
}

export default App