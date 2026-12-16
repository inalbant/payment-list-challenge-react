import { Component, type PropsWithChildren } from "react";
import { I18N } from "../constants/i18n";
import { ErrorBox, SearchButton } from "./components";

export class PaymentErrorBoundary extends Component<PropsWithChildren> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <ErrorBox role="alert">
        <p>{I18N.SOMETHING_WENT_WRONG}</p>
        <SearchButton type="button" onClick={() => this.setState({ failed: false })}>
          {I18N.TRY_AGAIN}
        </SearchButton>
      </ErrorBox>
    );
  }
}
