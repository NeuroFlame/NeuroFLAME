import { useState, useEffect } from 'react'
import { Alert, AlertTitle, Box, Button, Typography } from '@mui/material'
import Grid from '@mui/material/Grid2'
import { useNavigate } from 'react-router-dom'
import { useRunResults } from './useRunResults'
import FileTree from './FileTree'
import CSVViewer from './CSVViewer'
import MatViewer from './MatViewer'
import NiiVueViewer from './NiiVueViewer'
import TextViewer from './TextViewer'
import ResultReportViewer from './ResultReportViewer'
import { useUserState } from '../../contexts/UserStateContext'
import {
  LocalComputationError,
  SHARED_SITE_FAILURE_MESSAGE,
} from '../../apis/edgeApi/getLocalComputationError'
import { RunDetails } from '../../apis/centralApi/generated/graphql'
import { useRunErrorDetails } from './useRunErrorDetails'
import { RunErrorCard } from '../RunDetails/RunErrorCard'
import { electronApi } from '../../apis/electronApi/electronApi'

function RunErrorsDisplay({
  localComputationError,
  runErrorDetails,
  runErrorsError,
  userId,
}: {
  localComputationError: LocalComputationError | null;
  runErrorDetails: RunDetails | null;
  runErrorsError: string | null;
  userId: string;
}) {
  const sharedRunErrors = runErrorDetails?.runErrors.filter((runError) =>
    !(
      !runError.vault &&
      localComputationError &&
      runError.user.id === userId &&
      runError.message === SHARED_SITE_FAILURE_MESSAGE
    ),
  ) ?? []

  return (
    <>
      {localComputationError && (
        <Grid size={{ sm: 12 }}>
          <Alert severity='error' sx={{ borderRadius: 2 }}>
            <AlertTitle>Local computation failed</AlertTitle>
            {localComputationError.scope && (
              <strong>[{localComputationError.scope}] </strong>
            )}
            {localComputationError.errorType && (
              <strong>{localComputationError.errorType}: </strong>
            )}
            {localComputationError.message}
          </Alert>
        </Grid>
      )}
      {runErrorsError && (
        <Grid size={{ sm: 12 }}>
          <Alert severity='warning'>
            <AlertTitle>Shared run errors unavailable</AlertTitle>
            {runErrorsError}
          </Alert>
        </Grid>
      )}
      {sharedRunErrors.length > 0 && (
        <Grid size={{ sm: 12 }}>
          <Box p={2} borderRadius={2} marginBottom={2} bgcolor='var(--nf-surface)'>
            <Typography variant='h6' gutterBottom>
              Consortium run errors
            </Typography>
            {sharedRunErrors.map((runError, index) => (
              <RunErrorCard
                key={`${runError.timestamp}-${runError.vault?.id ?? runError.user.id}-${index}`}
                timestamp={runError.timestamp}
                source={runError.vault?.name ?? runError.user.username}
                message={runError.message}
              />
            ))}
          </Box>
        </Grid>
      )}
    </>
  )
}

export default function RunResults() {
  const navigate = useNavigate()
  const { userId } = useUserState()

  const {
    consortiumId,
    runId,
    fileList,
    loading,
    error,
    localComputationError,
    frameSrc,
    setFrameSrc,
    indexSrc,
    edgeClientRunResultsUrl,
    filesPanelWidth,
    filesPanelShow,
    iframePanelWidth,
    iframeExpanded,
    arrowForwardShow,
    handleHideFiles,
    handleShowFiles,
  } = useRunResults()

  const {
    runDetails: runErrorDetails,
    error: runErrorsError,
  } = useRunErrorDetails(runId)

  const [currentFile, setCurrentFile] = useState<string>('')
  const [folderError, setFolderError] = useState<string | null>(null)

  const handleOpenResultsFolder = async () => {
    setFolderError(null)
    try {
      const result = await electronApi.openRunResultsFolder({
        consortiumId: consortiumId ?? '',
        runId: runId ?? '',
        participantId: userId,
      })
      if (!result.opened) setFolderError(result.error)
    } catch (openError) {
      console.error('Failed to open results folder', openError)
      setFolderError('Could not open the results folder.')
    }
  }

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // Reports can post messages too; only show files from this machine's run results.
      if (
        event.data?.type === 'view-nifti' &&
        typeof event.data.url === 'string' &&
        edgeClientRunResultsUrl &&
        event.data.url.startsWith(`${edgeClientRunResultsUrl}/`)
      ) {
        setCurrentFile(event.data.url.split('/').pop()?.split('?')[0] ?? '')
        setFrameSrc(event.data.url)
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [setFrameSrc, edgeClientRunResultsUrl])

  if (loading) {
    return (
      <Grid container spacing={2} padding={2}>
        <Grid size={{ sm: 12 }}>
          <div>Loading...</div>
        </Grid>
      </Grid>
    )
  }

  if (error) {
    return (
      <Grid container spacing={2} padding={2}>
        <Grid size={{ sm: 12 }}>
          <Typography
            variant='h6'
            color='error'
            style={{ marginBottom: '1rem' }}
          >
            {error}
          </Typography>
        </Grid>
        <RunErrorsDisplay
          localComputationError={localComputationError}
          runErrorDetails={runErrorDetails}
          runErrorsError={runErrorsError}
          userId={userId}
        />
        <Grid size={{ sm: 12 }}>
          <Button
            variant='contained'
            color='primary'
            onClick={() => navigate(-1)}
          >
            Go Back
          </Button>
        </Grid>
      </Grid>
    )
  }

  const commonPrefix = (() => {
    if (!fileList.length) return ''
    const paths = fileList.map((file) => file.url.split('/'))
    const first = paths[0]

    const prefix: string[] = []
    for (let i = 0; i < first.length; i++) {
      const segment = first[i]
      if (paths.every((p) => p[i] === segment)) {
        prefix.push(segment)
      } else {
        break
      }
    }

    return prefix.join('/') + (prefix.length ? '/' : '')
  })()

  const fileListForTree = fileList.map((file) => ({
    ...file,
    displayUrl: file.url.replace(commonPrefix, ''), // ← for display only
  }))

  return (
    <Grid container spacing={2} padding={2}>
      <Grid size={{ sm: 12 }}>
        <Box display='flex' justifyContent='space-between' alignItems='center'>
          <h1>Run Results: <span style={{ color: 'var(--nf-text)' }}>{runId}</span></h1>
          <Box textAlign='right'>
            <Button
              variant='contained'
              color='primary'
              style={{ margin: '0 0 1rem 0' }}
              onClick={() => navigate(`/consortium/details/${consortiumId}`)}
            >
              View Consortium
            </Button>
            <Button
              variant='contained'
              color='success'
              style={{ margin: '0 0 1rem 1rem' }}
              onClick={() => navigate(`/run/details/${runId}`)}
            >
              View Run Details
            </Button>
            <Button
              variant='outlined'
              color='primary'
              style={{ margin: '0 0 1rem 1rem' }}
              href={`${edgeClientRunResultsUrl}/zip/${consortiumId}/${runId}/${userId}/`}
            >
              Download Results
            </Button>
            <Button
              variant='outlined'
              color='primary'
              style={{ margin: '0 0 1rem 1rem' }}
              onClick={handleOpenResultsFolder}
            >
              Open Results Folder
            </Button>
            {folderError && (
              <Typography color='error' fontSize='small'>{folderError}</Typography>
            )}
          </Box>
        </Box>
      </Grid>
      <RunErrorsDisplay
        localComputationError={localComputationError}
        runErrorDetails={runErrorDetails}
        runErrorsError={runErrorsError}
        userId={userId}
      />
      <Grid size={filesPanelWidth} style={{ transition: 'width 0.5s' }}>
        <Box display={filesPanelShow}>
          <Typography variant='h6' style={{ marginTop: '2rem' }}>
            Files:
          </Typography>
          <div style={{ height: '75vh', overflowY: 'scroll' }}>
            <ul style={{ listStyle: 'none', margin: '0', padding: '0' }}>
              <FileTree
                fileList={fileListForTree}
                setFrameSrc={setFrameSrc}
                setCurrentFile={setCurrentFile}
                edgeClientRunResultsUrl={edgeClientRunResultsUrl ?? ''}
              />
            </ul>
          </div>
        </Box>
      </Grid>
      <Grid
        size={iframePanelWidth}
        style={{
          transition: 'width 0.5s',
          marginTop: iframeExpanded ? '-1rem' : '0rem',
        }}
      >
        <Button
          variant='text'
          size='small'
          onClick={handleShowFiles}
          style={{ display: arrowForwardShow, background: 'var(--nf-surface)' }}
        >
          Show Result Files
        </Button>
        <Button
          variant='text'
          size='small'
          onClick={handleHideFiles}
          style={{ display: filesPanelShow, background: 'var(--nf-surface)' }}
        >
          Expand Results Panel
        </Button>
        {indexSrc && frameSrc !== indexSrc && (
          <Button
            variant='outlined'
            size='small'
            onClick={() => { setFrameSrc(indexSrc); setCurrentFile('') }}
            style={{ background: 'var(--nf-surface)' }}
          >
            ← Back to Report
          </Button>
        )}
        <Box
          style={{
            background: 'var(--nf-surface)',
            minHeight: 'calc(50vh)',
            padding: '0.25rem 1rem 1rem',
          }}
        >
          {currentFile && (
            <h3 style={{ padding: '1rem 0 0' }}>
              <span style={{ color: 'var(--nf-text)' }}>Viewing:</span> {currentFile}
            </h3>
          )}
          {frameSrc ? (
            frameSrc.includes('.csv') ? (
              <CSVViewer fileUrl={frameSrc} />
            ) : frameSrc.includes('.nii') ? (
              <NiiVueViewer fileUrl={frameSrc} />
            ) : frameSrc.includes('.mat') ? (
              <MatViewer fileUrl={frameSrc} />
            ) : frameSrc.includes('.m') ? (
              <TextViewer fileUrl={frameSrc} />
            ) : (
              <ResultReportViewer src={frameSrc} />
            )
          ) : (
            <div
              style={{
                background: 'var(--nf-surface)',
                height: 'calc(100vh - 225px)',
                padding: '1rem',
              }}
            >
              <h2>No index.html file in the output folder.</h2>
              <p>You're welcome to view the files on the left.</p>
            </div>
          )}
        </Box>
      </Grid>
    </Grid>
  )
}
