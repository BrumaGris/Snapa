import screen01 from '../assets/steps/phone-screen-01.png'
import screen02 from '../assets/steps/phone-screen-02.png'
import screen03 from '../assets/steps/phone-screen-03.png'
import screen04 from '../assets/steps/phone-screen-04.png'
import screen05 from '../assets/steps/phone-screen-05.png'
import { useRef } from 'react'
import { useStepsScroll } from '../lib/useStepsScroll'
import phoneFrame from '../assets/steps/Steps-phone-frame.png'
import './Steps.css'

// The five stacked images follow the Figma layer order: 05 is on top.
const screens = [screen01, screen02, screen03, screen04, screen05]
const features = [
  {
    number: '01',
    label: 'Live Preview',
    tabletLabel: 'Live Preview',
    mobileLabel: 'Live Preview',
    title: 'Live preview on your phone',
    titleLines: ['Live preview on', 'your phone'],
    description:
      'See the exact composition and framing in real time before taking the shot.',
    descriptionLines: [
      'See the exact composition and framing in real',
      'time before taking the shot.',
    ],
  },
  {
    number: '02',
    label: 'Remote shutter release',
    tabletLabel: 'Remote shutter release',
    mobileLabel: 'Remote shutter\nrelease',
    title: 'Remote shutter release',
    titleLines: ['Remote shutter', 'release'],
    description:
      'Trigger the camera from your phone to shoot hands-free and stay in the frame.',
    descriptionLines: [
      'Trigger the camera from your phone to shoot',
      'hands-free and stay in the frame.',
    ],
  },
  {
    number: '03',
    label: 'Pre-Shot Adjustments',
    tabletLabel: 'Pre-Shot Adjustments',
    mobileLabel: 'Pre-Shot\nAdjustments',
    title: 'Pre-Shot Adjustments',
    titleLines: ['Pre-Shot', 'Adjustments'],
    description:
      'Fine-tune light, brightness, and camera settings in the app before capturing the image.',
    descriptionLines: [
      'Fine-tune light, brightness, and camera settings',
      'in the app before capturing the image.',
    ],
  },
  {
    number: '04',
    label: 'Print from your smartphone gallery',
    tabletLabel: 'Print from your\nsmartphone gallery',
    mobileLabel: 'Print from your\nsmartphone gallery',
    title: 'Print from your smartphone gallery',
    titleLines: ['Print from your', 'smartphone gallery'],
    description:
      'Send selected images from your phone to the camera and print them instantly.',
    descriptionLines: [
      'Send selected images from your phone to the camera',
      'and print them instantly.',
    ],
  },
]

export function Steps() {
  const stageRef = useRef<HTMLElement>(null)
  const goToStep = useStepsScroll(stageRef)

  return (
    <section
      className="Steps"
      id="steps"
      aria-labelledby="steps-title"
      ref={stageRef}
    >
      <div className="Steps-pin">
        <div className="Steps-title-wrap">
          <h2 className="Steps-title" id="steps-title">
            <span className="Steps-title-variant Steps-title-desktop">
              Control
              <br />
              the Shoot
              <br />
              from your Phone
            </span>
            <span className="Steps-title-variant Steps-title-tablet">
              Control the Shoot
              <br />
              from your Phone
            </span>
            <span className="Steps-title-variant Steps-title-mobile">
              Control the
              <br />
              Shoot from your
              <br />
              Phone
            </span>
            <span className="Steps-title-layer" aria-hidden="true" />
          </h2>
          <p className="Steps-sub">
            <span className="Steps-sub-source">
              {
                'Snapa connects to a mobile app for iOS\nand Android, turning your smartphone into\na remote viewfinder and control center.'
              }
            </span>
            <span className="Steps-sub-layer" aria-hidden="true" />
          </p>
        </div>

        <div
          className="Steps-phone"
          aria-label="Snapa mobile app home screen"
          role="img"
        >
          <div className="Steps-phone-content">
            {screens.map((screen, index) => (
              <img
                className="steps-phone-img"
                src={screen}
                alt=""
                aria-hidden="true"
                style={{ zIndex: index + 1 }}
                key={screen}
              />
            ))}
          </div>
          <img
            className="Steps-phone-frame"
            src={phoneFrame}
            alt=""
            aria-hidden="true"
          />
        </div>

        <div className="Steps-list" aria-label="Four app features">
          {features.map((feature, index) => (
            <div className="Steps-list-item" key={feature.number}>
              <button
                className="Steps-list-button"
                type="button"
                onClick={() => goToStep(index + 1)}
                aria-label={`Show ${feature.title}`}
              >
                <span className="Steps-list-number-wrap">
                  <span className="Steps-list-number">{feature.number}</span>
                </span>
                <span className="Steps-list-title" aria-hidden="true">
                  <span className="Steps-label-wide">{feature.label}</span>
                  <span className="Steps-label-tablet">
                    {feature.tabletLabel}
                  </span>
                  <span className="Steps-label-mobile">
                    {feature.mobileLabel}
                  </span>
                </span>
              </button>
            </div>
          ))}
        </div>

        <div className="Steps-panels">
          {features.map((feature, index) => (
            <article
              className={`Steps-panel Steps-${index + 1}`}
              aria-hidden="true"
              key={feature.number}
            >
              <h3 className="Steps-1-title" aria-label={feature.title}>
                {feature.titleLines[0]}
                <br className="Steps-copy-break" /> {feature.titleLines[1]}
              </h3>
              <p className="Steps-1-sub" aria-label={feature.description}>
                {feature.descriptionLines[0]}
                <br className="Steps-copy-break" />{' '}
                {feature.descriptionLines[1]}
              </p>
            </article>
          ))}
        </div>
        <span
          className="sr-only Steps-status"
          role="status"
          aria-live="polite"
        />
      </div>
    </section>
  )
}
